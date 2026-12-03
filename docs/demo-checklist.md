# Final demo and accessibility checklist

The automated suite cannot prove browser interaction, visual contrast or video duration. Complete this checklist in the built site before submitting.

## Preview the exact production build

```powershell
npm run build:site
npm run preview:site
```

Open:

- `http://localhost:4173/igor/`
- `http://localhost:4173/salt-circle/`

## Stitch Lab primary path

- [ ] Start identifies Stitch Lab as an adversarial policy arena and defines Night Watch in plain words.
- [ ] Press **Try it with the starter rules**. The result is measured engine output, not a sample notice.
- [ ] Night Watch 1 shows 45 walkers, all six strategy rows and `registry` as unread.
- [ ] Coverage includes the visible limitation that it is not proof of safety or completeness.
- [ ] The first walker and primary CTA open monster #17.
- [ ] Autopsy animates from nine stitches to two, or opens at the result when reduced motion is enabled.
- [ ] The remaining stitches are a child's ID number and a made-up name; the blind spot is `registry`.
- [ ] One-more-cut evidence names `low-doc-score` and `under-18` from actual policy replay.
- [ ] Ward B starts selected with the visible demo preference.
- [ ] Night Watch 2 shows zero residual walkers, 4 villagers rejected and 125 reviewed.
- [ ] Crypt offers one JSON download per caught monster and says it is enforced only after the entry is committed under `crypt/` and `npm run report` runs. It does not claim hook or pull-request enforcement.

## Ward Circle primary path

- [ ] Night Watch 1 shows one engine-backed guardrail, not six scaffold guardrails.
- [ ] Coverage shows `actionType` and `amount` read, `runningTotal` unread, and `split-refund` exercised.
- [ ] Breach replay shows four $499 refunds and a $1,500 harm line.
- [ ] Dropping one refund leaves $1,497 and removes harm.
- [ ] Ward A shows 39 villagers blocked; Ward B shows 39 reviewed; Ward C shows residual walkers and `incomplete`.
- [ ] Night Watch 2 reruns the same 500 tasks.

## Keyboard-only check

For both apps, disconnect or avoid the mouse:

- [ ] Tab order follows the visual order.
- [ ] Every link, button, tab, disclosure and timeline step has a visible focus outline.
- [ ] Enter and Space activate buttons; Enter activates links.
- [ ] Stitch Lab rule-source tabs support Left and Right arrows.
- [ ] Autopsy playback and Ward Circle replay controls work from the keyboard.
- [ ] No keyboard trap exists in glossary popovers; Escape closes them.

## Reduced motion

Enable **Windows Settings → Accessibility → Visual effects → Animation effects: Off**, or emulate `prefers-reduced-motion: reduce` in browser developer tools.

- [ ] Stitch Lab's applicant field, autopsy and crypt do not require animation to understand the result.
- [ ] Ward Circle opens the breach at the final state and disables replay-only decoration.
- [ ] All final values remain visible.

## Visual check

- [ ] Text remains readable at 200% browser zoom.
- [ ] Status is communicated with text, not color alone.
- [ ] Light and dark themes have readable body, hint, button and focus text.
- [ ] No horizontal page scroll at a 360px viewport, except code blocks designed to scroll internally.

## Three-minute recording plan

Target: **2:45**, leaving fifteen seconds of margin.

| Time | Show | Say |
|---|---|---|
| 0:00–0:18 | Front door and Stitch Lab Start | “RIP is a haunted attacker-versus-defender arena for decision policies. One skeleton powers two worlds.” |
| 0:18–0:42 | Raise monsters; Night Watch 1 | “The same seed raises 880 villagers and 120 monsters. Forty-five harmful scenarios walk through the baseline policy.” |
| 0:42–1:17 | Coverage and monster #17 | “The Watch exercised six attack strategies, but the policy never reads registry. Monster #17 is our counterexample.” |
| 1:17–1:47 | Autopsy | “Nine stitches shrink to a child's ID number and a made-up adult name. One more cut fires a real policy reason.” |
| 1:47–2:14 | Wards and Night Watch 2 | “RIP does not call one defense best. Ward B leaves zero residual walkers and preserves the 1% rejection promise, at the price of human review.” |
| 2:14–2:36 | Ward Circle | “The same skeleton finds a stateful agent breach: four $499 refunds pass because no guardrail reads the running total.” |
| 2:36–2:45 | Repo tree and `.kiro` | “Kiro specs, steering, properties and three custom reviewers built and checked the arena.” |

## Submission checks

- [ ] Public GitHub repository opens in a signed-out browser.
- [ ] GitHub About section displays the MIT license.
- [ ] `.kiro/` is visible at repository root.
- [ ] `apps/igor/` and `apps/salt-circle/` are visible as separate folders.
- [ ] Live app URL opens without login.
- [ ] YouTube video is public and under three minutes.
- [ ] Devpost text does not claim crypt enforcement, MCP, Powers, Crew, Web or hooks that were not actually used.
