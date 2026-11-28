import { useState, type CSSProperties } from "react";
import { Header } from "../components/Header";
import { IconDownload } from "../components/Icons";
import { NextStep } from "../components/NextStep";
import { Term } from "../components/Term";
import { useLab, useRun } from "../lab/lab-state";
import { href } from "../lab/route";
import type { CryptEntry, LabRun } from "../lab/types";

const SHOWN = 16;
const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : "0");

// Saving happens in this tab: a Blob and a temporary link. Nothing is sent anywhere.
function save(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

// TODO(engine): the crypt format is set by the crypt-and-cli spec. This is a stand-in.
function cryptJson(run: LabRun, fixRule: string) {
  return JSON.stringify(
    { note: "Sample crypt from the Igor screens. Not the crypt-and-cli format.", seed: run.seed, pack: run.packId, fix: fixRule, monsters: run.crypt },
    null,
    2,
  );
}

function reportMd(run: LabRun, fixRule: string, villagersReview: number) {
  const t = run.totals;
  return [
    "# RIP report (sample)",
    "",
    `Seed ${run.seed} · pack ${run.packId} · fix: \`${fixRule}\``,
    "",
    `- ${run.crypt.length} of ${run.crypt.length} crypt monsters still caught`,
    `- 0 monsters walk in ${t.applicants} applicants`,
    `- villagers: ${t.villagersRejected} rejected, ${villagersReview} in review`,
    "",
  ].join("\n");
}

export function CryptScreen() {
  const run = useRun();
  const lab = useLab();
  const [removed, setRemoved] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const fix = run.fixes.find((f) => f.id === lab.chosenFixId);

  if (!lab.buried || !fix) {
    return (
      <>
        <Header step={4} />
        <main className="page">
          <section className="card stack" style={{ gap: 16 }}>
            <p className="kicker">The crypt</p>
            <h1 className="title">The crypt is empty.</h1>
            <p className="lede">Monsters are buried here once you cast a Ward that stops them. Each one then becomes a regression test.</p>
            <a className="btn btn-night" style={{ alignSelf: "flex-start" }} href={href({ screen: lab.run ? "close-the-gap" : "start" })}>
              {lab.run ? "Close the gap" : "Start a run"}
            </a>
          </section>
        </main>
      </>
    );
  }

  // Visual preview only. Persistent crypt replay belongs to crypt-and-cli.
  const rises = (monster: CryptEntry) => removed && monster.pattern === "Borrowed number";
  const risen = run.crypt.filter(rises);
  const shown = showAll ? run.crypt : run.crypt.slice(0, SHOWN);
  const review = run.totals.villagersReview + fix.villagersReviewDelta;

  const cli = removed
    ? [
        "$ npm run report",
        "  Current command: writes the deterministic Night Watch report.",
        `  Preview only: removing Ward ${fix.id} would re-run ${run.crypt.length} retained counterexamples.`,
        "  Crypt persistence and exit 1 on regression are not wired yet.",
      ]
    : [
        "$ npm run report",
        `  rules/${run.packId}.json + Ward ${fix.id} · seed ${run.seed}`,
        `  Night Watch: ${fix.nightWatch.walked} monsters walk · ${fix.nightWatch.caught} caught`,
        `  villagers: ${fix.nightWatch.villagersRejected} rejected · ${fix.nightWatch.villagersReview} in review`,
        "  reports/latest.md written · crypt enforcement planned",
      ];

  return (
    <>
      <Header step={4} />
      <main className="page" style={{ gap: 32 }}>
        <section className="section-head" style={{ alignItems: "flex-end", gap: 20 }}>
          <div className="stack" style={{ flex: "999 1 520px", minWidth: 0 }}>
            <p className="kicker">The crypt</p>
            <h1 className="title" aria-live="polite">
              {removed ? `${risen.length} tombstones rise in this preview.` : `${run.crypt.length} counterexamples staged for the crypt.`}
            </h1>
            <p className="lede">
              This is an illustrative preview of the <Term word="crypt" /> regression flow. The current CLI writes the Night Watch report; persistent crypt replay and exit-on-regression are not implemented yet.
            </p>
          </div>
          <button type="button" className={removed ? "btn btn-night" : "btn btn-quiet"} aria-pressed={removed} onClick={() => setRemoved(!removed)}>
            {removed ? `Put Ward ${fix.id} back` : `Try it: remove Ward ${fix.id}`}
          </button>
        </section>

        <section className="card-night stack" aria-labelledby="crypt-watch" style={{ gap: 14 }}>
          <div className="section-head">
            <div className="stack" style={{ gap: 4 }}>
              <p className="kicker">Night Watch 2 · Ward {fix.id}</p>
              <h2 id="crypt-watch">The defender survived the re-run</h2>
            </div>
            <span className="pill pill-review mono">{fix.nightWatch.policyVersion}</span>
          </div>
          <div className="grid-4">
            <div className="night-result"><strong>{fix.nightWatch.walked}</strong><span>monsters walk ({signed(fix.nightWatch.delta?.walkers ?? 0)})</span></div>
            <div className="night-result"><strong>{fix.nightWatch.caught}</strong><span>monsters caught</span></div>
            <div className="night-result"><strong>{fix.nightWatch.villagersRejected}</strong><span>villagers rejected ({signed(fix.nightWatch.delta?.villagersRejected ?? 0)})</span></div>
            <div className="night-result"><strong>{fix.nightWatch.villagersReview}</strong><span>villagers review ({signed(fix.nightWatch.delta?.villagersReview ?? 0)})</span></div>
          </div>
          <p className="muted">
            Same seed, same attackers, defended policy. The crypt below is the regression memory for counterexamples caught by this Ward.
          </p>
        </section>

        <section aria-label="Buried monsters" className="yard">
          <ul className="stones">
            {shown.map((m, i) => {
              const up = rises(m);
              return (
                <li key={m.monsterId} style={{ "--i": i } as CSSProperties}>
                  <div className="stone" data-risen={up}>
                    <small>{up ? "RISEN" : "HERE LIES"}</small>
                    <strong>#{m.monsterId}</strong>
                    <span>{m.stitches} stitches</span>
                  </div>
                  <span className="stone-caption" data-risen={up}>
                    {up ? "Walks again" : "Still caught"}
                  </span>
                </li>
              );
            })}
          </ul>
          <div className="ground" />
          <p style={{ margin: 0, padding: "12px 0 16px", fontSize: 13, color: "var(--ink-2)", textAlign: "center" }}>
            Showing {shown.length} of {run.crypt.length} ·{" "}
            <button type="button" onClick={() => setShowAll(!showAll)} style={{ background: "none", border: "none", padding: 0, color: "var(--ember-text)", textDecoration: "underline", cursor: "pointer" }}>
              {showAll ? "show fewer" : "see all"}
            </button>
          </p>
        </section>

        <section className="row" style={{ alignItems: "stretch" }}>
          <div className="main card-night stack" style={{ gap: 12 }}>
            <div className="section-head">
              <h2 style={{ fontSize: 18 }}>Current CLI and planned crypt check</h2>
              <button
                type="button"
                className="btn"
                style={{ minHeight: 36, padding: "0 12px", border: "1px solid #4A4552", background: "transparent", color: "var(--on-night)", fontFamily: "var(--font)", fontSize: 13, fontWeight: 500 }}
                onClick={() => void navigator.clipboard?.writeText("npm run report")}
              >
                Copy command
              </button>
            </div>
            <pre className="terminal">{cli.join("\n")}</pre>
            <p className="muted" style={{ fontSize: 13 }}>
              The report command works today. The rule-save hook remains disabled, and the current GitHub Action deploys the static site; neither enforces the crypt yet.
            </p>
          </div>

          <div className="side card stack" style={{ gap: 14 }}>
            <h2 style={{ fontSize: 18 }}>Take the crypt with you</h2>
            <p style={{ fontSize: 14, color: "var(--ink-2)" }}>
              {run.crypt.length} monsters, the seed and the rules they were caught with.
            </p>
            <button type="button" className="btn btn-night" onClick={() => save("crypt.json", cryptJson(run, fix.ruleCode), "application/json")}>
              <IconDownload />
              Download crypt.json
            </button>
            <button type="button" className="btn btn-quiet" onClick={() => save("latest.md", reportMd(run, fix.ruleCode, review), "text/markdown")}>
              Download report.md
            </button>
            <a href={href({ screen: "start" })} style={{ fontSize: 14, fontWeight: 600 }}>
              Start a new run
            </a>
          </div>
        </section>
      </main>

      <NextStep
        label={removed ? "Preview the regression" : "Preview the crypt"}
        action={{ text: removed ? `Put Ward ${fix.id} back` : `Remove Ward ${fix.id}`, onClick: () => setRemoved(!removed) }}
      >
        {removed
          ? `Visual preview: without Ward ${fix.id}, ${risen.length} borrowed-number tombstones rise. No CLI failure is produced yet.`
          : `Remove Ward ${fix.id} to preview how retained counterexamples will expose a regression once crypt enforcement lands.`}
      </NextStep>
    </>
  );
}
