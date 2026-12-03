import { useMemo, useState, type CSSProperties } from "react";
import { Header } from "../components/Header";
import { IconCheck } from "../components/Icons";
import { MonsterPortrait } from "../components/MonsterPortrait";
import { NextStep } from "../components/NextStep";
import { Term } from "../components/Term";
import { useLab, useRun } from "../lab/lab-state";
import { useProgress, useReducedMotion } from "../lab/motion";
import { href } from "../lab/route";
import { REJECT_PROMISE } from "../lab/sample-run";
import type { MemberMark } from "../lab/types";

const MARK_CLASS: Record<MemberMark, string> = {
  "monster-walked": "m-walked",
  "monster-caught": "m-caught",
  "villager-rejected": "m-rejected",
  "villager-review": "m-review",
  "villager-approved": "m-approved",
};

// The dots animate in CSS with a 2.2ms step each (motion.css). The counters
// follow the same clock so they land together.
const DOT_STEP_MS = 2.2;
const SWARM_SIZE = 24;

const pct = (n: number, of: number) => `${((n / of) * 100).toFixed(1)}%`;

export function LabScreen() {
  const run = useRun();
  const lab = useLab();
  const reduce = useReducedMotion();
  const t = run.totals;
  const runMs = Math.round(run.marks.length * DOT_STEP_MS + 240);

  const [playKey, setPlayKey] = useState(0);
  const [playing, setPlaying] = useState(() => lab.playAttack && !reduce);
  const finish = () => {
    setPlaying(false);
    lab.attackPlayed();
  };
  const p = useProgress(playing, runMs, finish);

  // Running totals at each applicant, so the counters can follow the dots.
  const cumulative = useMemo(() => {
    const acc = { walked: 0, caught: 0, rejected: 0, review: 0 };
    return run.marks.map((m) => {
      if (m === "monster-walked") acc.walked++;
      else if (m === "monster-caught") acc.caught++;
      else if (m === "villager-rejected") acc.rejected++;
      else if (m === "villager-review") acc.review++;
      return { ...acc };
    });
  }, [run.marks]);

  const seen = playing ? Math.min(Math.floor(p * run.marks.length), run.marks.length) : run.marks.length;
  const now = (seen > 0 ? cumulative[seen - 1] : undefined) ?? { walked: 0, caught: 0, rejected: 0, review: 0 };
  const done = !playing;

  const keepsPromise = t.villagersRejected / t.villagers <= REJECT_PROMISE;
  const maxHits = Math.max(...run.hits.map((h) => Math.max(h.monstersCaught, h.villagersHit)), 1);
  const ruleNumber = (id: string) => run.hits.findIndex((h) => h.ruleId === id) + 1;
  const smallest = run.walkers[0];

  function replay() {
    setPlayKey((k) => k + 1);
    setPlaying(!reduce);
  }

  return (
    <>
      <Header step={2} />
      <main className="page">
        <section className="stack" style={{ gap: 14 }}>
          <p className="kicker">Night Watch 1 · Baseline policy</p>
          <h1 className="title" aria-live="polite">
            {done ? (
              <>
                <span style={{ color: "var(--ember-strong)" }}>{t.walked} monsters</span> walked through the defender.
              </>
            ) : (
              <>Sending applicants through your rules…</>
            )}
          </h1>
          {done ? (
            <p className="lede">
              This Night Watch is one reproducible attacker-versus-defender round. Of {t.monsters} synthetic attackers, {t.walked} were approved by your {run.hits.length}-rule policy. Along the way,{" "}
              {t.villagersRejected} honest people were turned away and {t.villagersReview} were held for review.
            </p>
          ) : (
            <div className="run-status">
              <span className="mono tabular" style={{ minWidth: 190 }}>
                Applicant {seen.toLocaleString("en-US")} of {run.marks.length.toLocaleString("en-US")}
              </span>
              <span className="run-track" aria-hidden="true">
                <span style={{ transform: `scaleX(${p})` }} />
              </span>
              <button type="button" className="linkish" onClick={finish}>
                Skip to the result
              </button>
            </div>
          )}
        </section>

        <section aria-label="Run totals" className="grid-4">
          <div className="stat stat-night">
            <span className="label">
              <span className="swatch m-walked" />
              <Term word="walk">Walked in</Term>
            </span>
            <span className="big tabular">{now.walked}</span>
            <span className="foot">fake applicants approved</span>
          </div>
          <div className="stat">
            <span className="label">
              <span className="swatch m-caught" />
              Caught
            </span>
            <span className="big tabular">{now.caught}</span>
            <span className="foot">fakes rejected or sent to review</span>
          </div>
          <div className="stat">
            <span className="label">
              <span className="swatch m-rejected" />
              <span>
                <Term word="villager">Villagers</Term> turned away
              </span>
            </span>
            <span className="big tabular">{now.rejected}</span>
            <span className="foot" style={{ display: "flex", alignItems: "center", gap: 6, color: done ? (keepsPromise ? "var(--ok)" : "#8A3A10") : undefined }}>
              {done && keepsPromise && <IconCheck color="currentColor" />}
              {done ? `${pct(t.villagersRejected, t.villagers)} · ${keepsPromise ? "promise is at most 1%" : "breaks the 1% promise"}` : "honest people rejected"}
            </span>
          </div>
          <div className="stat">
            <span className="label">
              <span className="swatch m-review" />
              Sent to review
            </span>
            <span className="big tabular">{now.review}</span>
            <span className="foot">honest people held for a human</span>
          </div>
        </section>

        {done && (
          <section aria-labelledby="coverage-title" className="card stack" style={{ gap: 18 }}>
            <div className="section-head">
              <div className="stack" style={{ gap: 4 }}>
                <h2 id="coverage-title">What this Night Watch exercised</h2>
                <p className="hint">
                  Coverage shows what ran. It does not prove the policy safe or the attack space complete.
                </p>
              </div>
              <span className="pill pill-review mono">{run.baselineWatch.policyVersion}</span>
            </div>

            <div className="grid-3" aria-label="Coverage summary">
              <div className="coverage-stat">
                <strong>{run.coverage.reasonsReached}/{run.coverage.reasons.length}</strong>
                <span>policy reasons reached</span>
              </div>
              <div className="coverage-stat">
                <strong>{run.coverage.signalsRead}/{run.coverage.signals.length}</strong>
                <span>signals read</span>
              </div>
              <div className="coverage-stat">
                <strong>{run.coverage.strategiesExercised}</strong>
                <span>attack strategies exercised</span>
              </div>
            </div>

            <details>
              <summary>See the coverage evidence</summary>
              <div className="coverage-columns">
                <div>
                  <h3>Policy reasons</h3>
                  <table className="coverage-table">
                    <thead><tr><th>Reason</th><th>Reached</th><th>Fired</th></tr></thead>
                    <tbody>
                      {run.coverage.reasons.map((reason) => (
                        <tr key={reason.reasonId}>
                          <td>{reason.label}</td>
                          <td className="tabular">{reason.reachedRecords}</td>
                          <td className="tabular">{reason.firedRecords}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div>
                  <h3>Signals</h3>
                  <ul className="coverage-signals">
                    {run.coverage.signals.map((signal) => (
                      <li key={signal.signal} data-read={signal.read}>
                        <span className="mono">{signal.signal}</span>
                        <strong>{signal.read ? "read" : "unread"}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3>Attack strategies</h3>
                  <table className="coverage-table">
                    <thead><tr><th>Strategy</th><th>Caught</th><th>Walked</th></tr></thead>
                    <tbody>
                      {run.coverage.strategies.map((strategy) => (
                        <tr key={strategy.strategyId}>
                          <td>{strategy.label}</td>
                          <td className="tabular">{strategy.caught}/{strategy.generated}</td>
                          <td className="tabular">{strategy.walked}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </details>
          </section>
        )}

        <section aria-labelledby="world" className="card stack" style={{ gap: 14 }}>
          <div className="section-head">
            <h2 id="world">
              The world of <Term word="seed">seed</Term> {run.seed}
            </h2>
            {done && (
              <button type="button" className="linkish" onClick={replay}>
                Replay the attack
              </button>
            )}
          </div>
          <p style={{ fontSize: 14, color: "var(--ink-2)" }}>
            Each square is one applicant. <strong style={{ color: "var(--ember-strong)" }}>Orange squares</strong> are monsters your
            rules let in.
          </p>
          <div key={playKey} className="attack-stage">
            {playing && (
              <div className="attack-swarm" aria-hidden="true">
                {Array.from({ length: SWARM_SIZE }, (_, i) => (
                  <span
                    key={i}
                    className={`swarm-monster ${i % 6 === 0 ? "swarm-walker" : "swarm-caught"}`}
                    style={{
                      "--lane": `${5 + ((i * 37) % 88)}%`,
                      "--drift": `${((i % 5) - 2) * 13}px`,
                      "--delay": `${i * 43}ms`,
                      "--tilt": `${((i % 7) - 3) * 4}deg`,
                      "--tilt-end": `${((i % 7) - 3) * -4}deg`,
                    } as CSSProperties}
                  />
                ))}
              </div>
            )}
            <div
              className="field"
              data-playing={playing}
              role="img"
              aria-label={`${t.applicants} applicants: ${t.walked} monsters walked, ${t.caught} caught, ${t.villagersRejected} villagers rejected, ${t.villagersReview} in review, ${t.villagers - t.villagersRejected - t.villagersReview} approved`}
            >
              {run.marks.map((m, i) => (
                <span key={i} className={MARK_CLASS[m]} style={{ "--i": i } as CSSProperties} />
              ))}
            </div>
          </div>
          <ul className="legend">
            <li><span className="swatch m-walked" />Monster walked in</li>
            <li><span className="swatch m-caught" />Monster caught</li>
            <li><span className="swatch m-rejected" />Villager, rejected</li>
            <li><span className="swatch m-review" />Villager, in review</li>
            <li><span className="swatch m-approved" />Villager, approved</li>
          </ul>
        </section>

        {done && (
          <section className="row">
            <div className="main stack" style={{ gap: 14 }}>
              <div className="section-head">
                <h2>Who walked in</h2>
                <span className="hint">Fewest fake parts first. Click one to see how it got in.</span>
              </div>
              <ul className="walkers stagger">
                {run.walkers.map((w, i) => (
                  <li key={w.monsterId} style={{ "--i": i } as CSSProperties}>
                    <a className="walker" href={href({ screen: "autopsy", monsterId: w.monsterId })}>
                      <MonsterPortrait pattern={w.pattern} />
                      <span className="who">
                        <strong>Monster #{w.monsterId}</strong>
                        <span className="hint">
                          {w.stitchesBefore} fake parts → {w.stitchesAfter}
                        </span>
                      </span>
                      <span className="what">
                        <strong style={{ color: "var(--ink)" }}>{w.pattern}</strong> · {w.summary}
                      </span>
                      <span className="go">Autopsy →</span>
                    </a>
                  </li>
                ))}
              </ul>
              {run.walkers.length < t.walked && (
                <p className="hint">
                  Showing {run.walkers.length} of {t.walked} walkers.
                </p>
              )}
            </div>

            <div className="side stack" style={{ gap: 24 }}>
              <div className="card stack" style={{ gap: 14 }}>
                <h2 style={{ fontSize: 20 }}>Which rule caught whom</h2>
                <p className="hint" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
                  <span className="swatch m-caught" /> monsters caught
                  <span className="swatch m-rejected" style={{ marginLeft: 8 }} /> villagers hit
                </p>
                <ul className="hits">
                  {run.hits.map((h, i) => (
                    <li key={h.ruleId}>
                      <span className="line">
                        <span>
                          <span className="mono" style={{ color: "var(--ink-3)" }}>R{ruleNumber(h.ruleId)}</span> {h.short}
                        </span>
                        <span className="mono" style={{ color: "var(--ink-2)" }}>
                          {h.monstersCaught} · {h.villagersHit}
                        </span>
                      </span>
                      <span className="bars" aria-hidden="true">
                        <span className="m-caught" style={{ width: `${(h.monstersCaught / maxHits) * 100}%`, "--i": i } as CSSProperties} />
                        <span className="m-rejected" style={{ width: `${(h.villagersHit / maxHits) * 100}%`, "--i": i } as CSSProperties} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="card-night stack" style={{ gap: 12 }}>
                <h2 style={{ fontSize: 18 }}>Checked on this run</h2>
                <ul className="checks">
                  <li><IconCheck />Same seed, same report</li>
                  <li><IconCheck />Every verdict names the rule that fired</li>
                  <li><IconCheck />Every walker is cut down until one more cut gets it caught</li>
                </ul>
              </div>
            </div>
          </section>
        )}
      </main>

      {done && smallest && (
        <NextStep label="Next · Step 3" action={{ text: `Shrink monster #${smallest.monsterId}`, href: href({ screen: "autopsy", monsterId: smallest.monsterId }) }}>
          Monster #{smallest.monsterId} got in with just {smallest.stitchesAfter} fake parts. See which ones, and what your rules missed.
        </NextStep>
      )}
    </>
  );
}
