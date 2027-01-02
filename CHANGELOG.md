# Changelog

Changes to this project, newest first. Versions before 0.5.0 are in the commit history.

## 0.7.0 (2026-12-31)

Twenty skills, up from seventeen. Eighteen of them run a script. No existing script, output, saved column or exit code changed, except for the fixes listed under Fixed.

### Added

- **sales-commission.** Works out what each rep is paid under a commission plan, from a plan file and a CSV of closed deals: tiers as multipliers of a base rate, paid marginally or retroactively, a threshold that works as a cliff, a cap as an amount or as a percent of target commission, a recoverable or non-recoverable draw, a balance brought forward, split credit, and clawbacks as deal rows with a negative amount. The script is `commission.js`. Every amount is held in whole cents, and there is one rounding rule: to the nearest cent, a half away from zero. An amount with more than two decimal places is left out and named, not rounded. `--out` saves every deal row with its credit and what it was counted as.
- The rules are those of the Sales Commission Calculator, a browser tool by the same author. The math was written again for Node and is not a copy of the browser file. A test holds the sample to that tool's example: a total payout of $101,930 on $1,427,833.34 of bookings with marginal tiers, and $111,930 with retroactive tiers.
- **snapshot-diff.** Compares two CSV exports of the same records by a record ID column: the records added, removed and changed, the cells that changed for each record as they were and as they are, how many records changed in each column, and the rows left out because they have no ID or repeat one. The script is `diff.js`. The newer file is named first and the older one with `--before`. `--ignore` leaves a column out. `--out` saves one row for each added record, each removed record and each changed cell.
- **renewal-calendar.** Lays out the renewals in a CSV of accounts month by month for a window, with the amount in each month, the renewals inside a notice period you give with their notice dates, and the rows with a renewal date that is missing, cannot be read, is before the day counted from or is after the window. The script is `renewals.js`. No notice period is assumed, and nothing is called late or at risk. `--out` saves every row with the date as read, its month and its status.
- Each of the three keeps its math or logic in one file, `commission-plan.js`, `export-diff.js` and `renewal-calendar.js`, which is the same file, byte for byte, in the GTM MCP Server. A new test, `shared-logic.test.js`, is the same in both repositories below its first lines and pins the hash of all three files and the same worked examples.

### Fixed

Fixes from a code review of this version. Some change what is printed or saved.

- **Row numbers are the rows of the file.** Blank rows were dropped before rows were numbered, so "row N" was not row N of a file with blank rows. Every "row N" in a report and every `Row` column of a saved file is now the row a spreadsheet program shows, blank rows counted, in every script. A file with no blank rows gives the same numbers as before.
- **A saved CSV in a spreadsheet program that splits on semicolons or tabs.** A cell was quoted only for a quote, a comma or a line break, so `x;=cmd` was saved bare and could open as a second cell that starts with `=`. A cell with a semicolon, a tab or a pipe is now quoted, and a cell where any part after a semicolon or a tab would start a formula gets the leading `'`. Cells with none of these are saved as before. This guard was not enough and is replaced by the one under "A saved CSV: the guard after a semicolon or a tab did not work" below.
- **Hidden characters.** Zero width characters (U+200B to U+200D), the invisible operators U+2060 to U+2064, the soft hyphen and the Unicode tag characters U+E0000 to U+E007F are now taken out of everything a script prints, and `--json` escapes them. The direction marks U+061C, U+200E and U+200F and the byte order mark now become spaces in every script, as the three new shared files already did.
- **sales-commission: below the threshold with bookings below zero.** The rule is unchanged and is the Sales Commission Calculator's: commission is zero whatever the bookings are, including below zero, and nothing is carried forward. The report printed "-$500 not paid" and a band row of +$500 for such a rep. It now says there is nothing to pay and nothing carried forward, and the Clawbacks line states the rule when the plan has a threshold. No figure changed. The wording was corrected again, see "below the threshold with bookings below zero, again" below.
- **sales-commission: the team's amount not paid.** A rep below the threshold with bookings below zero lowered it: $8,000 not paid for one rep and -$20 from the tiers for such a rep printed "$7,980 not paid". The amount is now added rep by rep, only where the threshold or the cap took commission off, so it stays $8,000. What such a rep was not charged is named beside it, as in "$8,000 not paid. -$20 below the threshold not charged", and `--json` has the new key `team.notCharged` next to `team.notPaid`. This is what the Sales Commission Calculator shows. No payout changed. The shared file `commission-plan.js` changed for this, with its pinned hash, and is still the same file, byte for byte, in the GTM MCP Server.
- **Documents.** The README said the Sales Commission Calculator reads `1.200` as 1.20. It refuses such an amount, as the script does, and the README now says so.
- **sales-commission: thousands written with a dot.** Zeros at the end of an amount were dropped before the decimal places were counted, so `1.200` was read as 1.20 and `45.000` as 45 while `1.234` was left out. The places are now counted as written: an amount with more than two digits after the decimal point is left out and named, as the documents already said. The same holds for a split percent.
- **sales-commission: a result too large to hold exactly.** A plan and deals whose commission or payout would pass 90,071,992,547,409.91 are refused with a plain message. Before, `--json` could carry a rounded figure such as 9.9999999999999e+25 while the text was exact. That limit was too high and is now 50,000,000,000,000.00, see "a figure that did not hold every cent" below.
- **sales-commission: the date and the deal name.** They are accepted and checked but not used in the result. `SKILL.md`, `--help` and the "Dates not kept" line said they were used or shown.
- **snapshot-diff: an ID header that is all digits.** With both files headed `7,name` and `--id 1`, the older file's ID column was looked up as position 7 and not found. The newer file's ID header is now matched in the older file as text. A position is only for a value you type.
- **snapshot-diff: two sides shown the same.** A change past character 40, or a tab against a space, printed the same text on both sides. The line now says where the two first differ, with a short piece of each side, or that they differ only in spacing or in characters that do not show. `--json` carries the same in a `difference` key on such a cell.
- **snapshot-diff: a column named like the other file's ID column.** When the two ID headers differ, a column in one file with the header of the other file's ID column was neither compared nor listed. It is now listed as not compared, with the reason, and `--json` has it under `notComparedBecauseOfAnIdHeader`.
- **snapshot-diff: `--before-id none`.** It gave a message about a column called `id`. `--id none` and `--before-id none` are now refused in plain words.
- **renewal-calendar: amounts with more than two decimal places.** They were rounded without a word, and unevenly: 1.005 to 1.00 and 2.675 to 2.68. Cents are now read from the text, and such an amount counts as one that could not be read.
- **Documents.** The README named six scripts that use today's date and left out `renewals.js`. It now names all seven, as SECURITY.md does. A plan's first tier may leave its `from` out, which the script always allowed and the documents did not say.
- **A saved CSV: the guard after a semicolon or a tab did not work.** The fix above put one `'` at the start of the whole cell. The part after the semicolon still started with `=`, and the quotes do not help when the cell is not the first of its line, so `Acme;=HYPERLINK(...)` in a deal name opened as a live formula in a spreadsheet program set to split on semicolons. The same held after a tab, after a pipe, after a line break inside a cell, and for a cell that starts with spaces. A cell is now guarded part by part: every part before or after a comma, semicolon, tab, pipe or line break that starts, after any spaces and quote marks, with `=`, `+`, `-` or `@` gets a `'` in front of it. So `x;=cmd` is saved as `x;'=cmd` where it was `'x;=cmd`, a tab followed by `=1+1` is saved with a `'` before the tab and one after it, and a signed number inside a longer cell, such as `a;-40`, now gets the `'` too. A cell that is a plain signed number or a phone number as a whole is still left as typed. The test that only looked at the shape of one cell is replaced by tests that save hostile cells away from the start of a line through the real scripts and split the saved text on each separator, with and without following quotes. The same file was opened in LibreOffice with the semicolon, the tab and the pipe as the separator: no formula. The `'` is text in the saved file and shows in those parts.
- **sales-commission: a figure that did not hold every cent.** The limit on a result was 90,071,992,547,409.91, but a number in `--json` stops holding every cent at about 70 million million: $74,992,500,012,349.76 in the text was 74992500012349.77 in `--json`. The limit is now 50,000,000,000,000.00, and up to it every number in `--json` is the figure in the text. A commission, a payout or a team total past it is refused with a plain message that names the new amount.
- **sales-commission: below the threshold with bookings below zero, again.** The lines said "nothing to pay and nothing carried forward" and "nothing is paid and nothing is carried forward". That was false for a rep with a draw or a balance brought forward, whose draw top-up, balance carried forward and payout are in the same report. The lines now speak of commission only: "no commission is paid and no commission below zero is carried forward". No number changed.
- **renewal-calendar: a total too large to hold.** Amounts were added as plain numbers with no check, so a very large file of very large amounts could give a total that was not exact. Amounts that add up to more than 50,000,000,000,000 are now refused with a plain message.
- **snapshot-diff: two IDs that look the same.** IDs are compared exactly and shown cleaned, so `A1` and `A1` with a zero width character in it were listed as "Changed: A1" and "Added: A1" with nothing to tell them apart. A listed ID that holds characters that do not show now says how many, and an ID shown as the same text as another ID says so. `--json` carries `idCharactersNotShown` and `idShownLikeAnother` on such a record and on no other.
- The five shared files changed, and the hashes pinned in `shared-logic.test.js` and `calculators.test.js` moved with them. They are still the same files, byte for byte, in the GTM MCP Server.

### The date a script counts from

- `renewals.js` takes `--today` like the six other scripts that count days. Leave it out and it uses this machine's date and says so on the "Today" line. That is the practice of this pack. The shared file itself never reads the clock: it does its day arithmetic by hand and is always given the day to count from. Every command shown for it passes a fixed `--today`.

### Security

- The guard tests cover the three new scripts: no network, no shell, no code built from text, no write outside `--out`, hostile headers and cells, a 1 MB cell, formula cells in the saved file, and oversized input. Each got its own hostile input in the tests that hold one for every script.
- `commission-plan.js`, `export-diff.js` and `renewal-calendar.js` load nothing. Only `commission.js`, `diff.js` and `renewals.js` load them. The guard tests were widened to allow exactly those three files beside `questions.js`, `capacity-plan.js` and `ltv-model.js`, and the pinned count of script files went from forty-eight to sixty.
- The pinned counts in the guard tests moved with the new files and nothing else: sample files from 20 to 25, skills from seventeen to twenty, scripts from fifteen to eighteen, and the scripts that take `--today` from six to seven.
- The plan file of `commission.js` is checked strictly: a fixed list of keys at the top, in every tier and for every rep, so `__proto__` and any unknown key are refused by name, a limit of 64 KB, and a top and a bottom for every number. The plan file and the older export of `diff.js` count as files being read, so `--out` can never replace them.

## 0.6.0 (2026-12-30)

Seventeen skills, up from fifteen. Fifteen of them run a script. This version also has fixes from a code review, and some of them change results.

### Added

- **sales-capacity.** Works out what a sales team is expected to book in a period from your own quota, attainment, ramp, non-selling time, seasonality, attrition and planned hires: capacity month by month, the gap to a target, how many more hires close it, rounded up with the exact figure, and the latest month each can start. The script is `capacity.js`. It reads a small JSON file of numbers and holds no benchmarks.
- **cac-payback-ltv.** Works out customer acquisition cost, payback and lifetime value from your own spend, new customers, revenue from one account, gross margin and churn, with every definition stated: which spend lines are counted, gross margin payback beside simple revenue payback, the break-even month on the curve, expected lifetime, lifetime value capped, uncapped and discounted with the headline marked, and LTV to CAC. The script is `cac-ltv.js`. It reads a small JSON file of numbers and holds no benchmarks or targets.
- The two use the math of the Sales Capacity Planner and the CAC Payback and LTV Calculator. Each keeps its math in one file, `capacity-plan.js` and `ltv-model.js`, which is the same file, byte for byte, in the GTM MCP Server. A test in each repository pins the hash of both files and the same worked examples. They differ from the browser tools in two ways, on purpose: a gap to target under half a currency unit counts as on plan, and a discounted lifetime value with no cap is given whenever each discounted month is worth less than the one before.
- Every skill that runs a command now says how to pass a value taken from a file: in single quotes, and stop and ask the user when it holds a single quote, a backtick or a dollar sign.

### Changed, with results that differ from 0.5.0

Check any saved numbers against a new run.

- `pipeline.js` and `forecast.js` now treat a stage as closed when it has the whole word closed, won or lost anywhere in it, in any letter case. Before, the stage had to start with one of those words. So a numbered or prefixed stage name, such as "7 - Closed Won", "Stage 6: Lost" or "Deal Won", is now closed and left out of the open deals, where it used to be counted as open. A stage such as "Won back" is now closed too. `coverage.js` already worked this way, so the three scripts now agree. Pass `--closed` when an open stage has one of those words in its name.
- `cycle.js` still reads won and lost from whole words, and now also takes "closed_won" and "closed_lost" written with an underscore, and the values "win" and "loss". A list given with `--won` or `--lost` is now matched without regard to letter case or punctuation, so "Closed-Won" in the list matches "closed won" in the file. The report states the rule in its `Won means` and `Lost means` lines.
- `cycle.js`, `funnel.js` and `coverage.js` guess their columns from the same header lists as the GTM MCP Server. `cycle.js` now takes a column headed "Opened" or "Open Date" as the created date and "Outcome" as the result. `funnel.js` takes "Pipeline Stage" as the stage, and more names for the furthest stage a lost record reached. `coverage.js` takes "Deal Size" and "TCV" as the amount and "Opened" as the created date. A test in each repository pins the lists.
- A file with the same header more than once: the first keeps its name and each repeat gets a number that no other header in the file has. "A, A, A (2)" used to come out as two columns called "A (2)". It is now "A, A (3), A (2)".
- The crm-dedupe skill fetches Dedupe CLI 0.7.0 at its pinned commit, `aa943d2147d374d5d02f29a95e8b7e674ea6979f`. It was 0.6.0. The sample output in the README is the same.
- The table of other tools in the README lists every tool in the series.

### Security

- The guard tests cover the two new scripts: no network, no shell, no code built from text, no write outside `--out`, hostile names and oversized input.
- `capacity-plan.js` and `ltv-model.js` are files of math that load nothing. Only `capacity.js` and `cac-ltv.js` load them. The guard tests were widened to allow exactly those two files beside `questions.js`.
- The two new scripts read a JSON file, not a table, so three guard tests treat them on their own: their size limit is 64 KB where the others have 50 MB and 500,000 rows, and the file they save holds months and numbers only, so the formula test checks that no text from the input reaches it. Their keys are checked against a fixed list, at the top and in every row, so `__proto__` and any unknown key are refused by name.
- The `sales-capacity` and `cac-payback-ltv` skills, where the agent writes the input file itself, carry the same rule as the other two such skills: never edit a file the user gave, and correct a file written for the skill only after the user agrees.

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
