import { useState, type CSSProperties } from "react";
import { Header } from "../components/Header";
import { IconDownload } from "../components/Icons";
import { NextStep } from "../components/NextStep";
import { Term } from "../components/Term";
import { useLab, useRun } from "../lab/lab-state";
import { go, href } from "../lab/route";
import type { LabRun } from "../lab/types";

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

  const shown = showAll ? run.crypt : run.crypt.slice(0, SHOWN);
  const review = run.totals.villagersReview + fix.villagersReviewDelta;
  const cryptByMonster = new Map(
    fix.cryptFiles.map((file) => [Number(file.entry.monsterId.replace(/^m/, "")), file]),
  );
  const demoFile = fix.cryptFiles.find((file) => file.entry.monsterId === "m17") ?? fix.cryptFiles[0];

  const cli = [
    "$ npm run report",
    "  all committed rule packs · deterministic Night Watches",
    "✓ crypt/stitch-lab-m17-registry-review.json · caught by review",
    "✓ 1 crypt entry caught · 0 rose · exit 0",
    "✓ reports/latest.md written",
  ];

  return (
    <>
      <Header step={4} />
      <main className="page" style={{ gap: 32 }}>
        <section className="section-head" style={{ alignItems: "flex-end", gap: 20 }}>
          <div className="stack" style={{ flex: "999 1 520px", minWidth: 0 }}>
            <p className="kicker">The crypt</p>
            <h1 className="title" aria-live="polite">
              {fix.cryptFiles.length} caught counterexamples ready for review.
            </h1>
            <p className="lede">
              Every download below is a valid version-1 <Term word="crypt" /> entry built from measured engine evidence. Review it, commit it under <span className="mono">crypt/</span>, then <span className="mono">npm run report</span> enforces it with exit 1 if it rises.
            </p>
          </div>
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
            {shown.map((monster, index) => {
              const file = cryptByMonster.get(monster.monsterId);
              return (
                <li key={monster.monsterId} style={{ "--i": index } as CSSProperties}>
                  <button
                    type="button"
                    className="stone"
                    disabled={!file}
                    aria-label={`Download crypt entry for monster ${monster.monsterId}`}
                    onClick={() => file && save(file.fileName, JSON.stringify(file.entry, null, 2) + "\n", "application/json")}
                  >
                    <small>HERE LIES</small>
                    <strong>#{monster.monsterId}</strong>
                    <span>{monster.stitches} stitches</span>
                  </button>
                  <span className="stone-caption">
                    {file ? "Download JSON" : "No committed Ward pack"}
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
              <h2 style={{ fontSize: 18 }}>Crypt enforcement in the CLI</h2>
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
              The committed crypt is replayed on every report. A rising entry writes the complete report and exits 1. The rule-save hook is enabled after this enforcement is validated.
            </p>
          </div>

          <div className="side card stack" style={{ gap: 14 }}>
            <h2 style={{ fontSize: 18 }}>Take the crypt with you</h2>
            <p style={{ fontSize: 14, color: "var(--ink-2)" }}>
              {fix.cryptFiles.length} measured entries. Click a tombstone to download one, review it, then commit it under crypt/.
            </p>
            <button
              type="button"
              className="btn btn-night"
              disabled={!demoFile}
              onClick={() => demoFile && save(demoFile.fileName, JSON.stringify(demoFile.entry, null, 2) + "\n", "application/json")}
            >
              <IconDownload />
              Download monster #17 JSON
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
        label="Crypt enforced"
        action={{ text: "Start a new run", onClick: () => go({ screen: "start" }) }}
      >
        Download and review a measured entry, commit it under <span className="mono">crypt/</span>, then run <span className="mono">npm run report</span>.
      </NextStep>
    </>
  );
}
