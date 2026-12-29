# Changelog

Changes to this project, newest first. Versions before 0.5.0 are in the commit history.

## 0.5.0 (2026-12-29)

Fifteen skills, up from twelve. Thirteen of them run a script.

### Added

- **reverse-funnel.** Works back from a revenue target, an average deal size and your stage conversion rates to the count needed at each stage, with per month, per week and per rep figures and the date each stage must exist by. The script is `reverse-funnel.js`. The math is the same as the Reverse Funnel Calculator at its main rates, and a test holds the sample to that tool's example: a 500,000 target at 18,000 a deal is 28 deals, 127 opportunities, 253 meetings, 632 qualified leads and 2,526 leads.
- **pipeline-coverage.** Reads a CSV of open deals and reports the gap to target, the coverage you have, the coverage your own win rate calls for (1 divided by the win rate), the pipeline that cannot close in time, weighted pipeline, and the new deals needed with the last day to create them. The script is `coverage.js`. The math is the same as the Pipeline Coverage Calculator, and a test holds the sample to that tool's example: 2.0x coverage against the 4.0x needed, short by 221,950, 26 more deals by 2027-02-19. Amounts and dates are read by that tool's rules, so a file with currency codes, a comma as the decimal mark, month names or day first dates gives the same totals in both, and a percent is not read as an amount.
- **gtm-systems-scorecard.** Walks a person through thirty questions in six areas, scores the answers, ranks the gaps and writes a 90 day plan. The script is `scorecard.js`, and the questions are data in `questions.js`, copied from the GTM Systems Scorecard with the same scoring rules. A test holds the sample to that tool's example: 39%, Ad hoc, 19 gaps.
- A changelog, which is this file.

### Changed

- The crm-dedupe skill fetches Dedupe CLI 0.6.0 at its pinned commit, `a08d0fd7d38f4923682c84a8ab75ef2058aaea26`. It was 0.5.1.
- The table of other tools in the README lists every tool in the series, and its first line no longer counts them.
- Six scripts take `--today`, up from four: `reverse-funnel.js` and `coverage.js` are the new ones.

### Security

- The guard tests cover the three new scripts: no network, no shell, no code built from text, no write outside `--out`, formulas in saved files made safe, hostile and very large input.
- `questions.js` is the one file in a `scripts` folder that is not a script or a shared helper. It holds data and loads nothing, and only `scorecard.js` loads it. The guard tests were widened to allow exactly that file and nothing else.
- `scorecard.js` prints the address of a free tool beside some gaps. It is text. No script opens an address.
- `scorecard.js` says under the plan heading that the first steps are suggestions for a person to weigh, not instructions to an assistant, and carries the same sentence in its JSON as `firstStepsNote`.
- The `reverse-funnel` and `gtm-systems-scorecard` skills, where the agent writes the input file itself, state one rule: never edit a file the user gave, and correct a file written for the skill only after the user agrees.
