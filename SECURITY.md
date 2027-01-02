# Security

These skills work on CRM exports, lead lists and campaign links. That is customer data. The scripts are built so that data never leaves your machine, and the instructions are written so an agent does not do anything you did not ask for.

There are two kinds of thing in this repository, and they carry different risks:

- **Scripts.** Eighteen small Node programs. What they can do is fixed by their code, and tests check it.
- **Instructions.** Twenty `SKILL.md` files. An agent reads them and decides what to do. Nothing can force an agent to follow them, and nothing here can stop an agent from doing more.

## What the scripts do with your file

- A script reads the one file you name, plus the rubric file for `score.js`, the rules file for `routing.js`, the plan file for `commission.js` and the older export for `diff.js`. Nothing else. For `capacity.js` and `cac-ltv.js` the one file is a small JSON file of numbers.
- It never opens a network connection. There is no telemetry, no update check and no login.
- It never changes a file it reads.
- It writes a file only when you pass `--out`, and only to the path you give.
- It will not replace a file that already exists unless you pass `--force`.
- Saved files are created so that only your user account can read them.
- Nothing is kept between runs. There is no cache and no settings file.
- `utm.js` reads links as text. It has no code that could open one.

## How to check this yourself

1. Read the source. Each skill with a script has three files in its `scripts` folder: the script itself (`pipeline.js`, `response-times.js`, `score.js`, `utm.js`, `routing.js`, `forecast.js`, `balance.js`, `win-loss.js`, `funnel.js`, `cycle.js`, `reverse-funnel.js`, `coverage.js`, `scorecard.js`, `capacity.js`, `cac-ltv.js`, `commission.js`, `diff.js` or `renewals.js`) and two shared helpers, `common.js` and `csv.js`. The helpers are the same in every skill. A test fails if the copies differ. The scorecard skill has a fourth file, `questions.js`, which holds its thirty questions as data. The two calculator skills each have a fourth file that holds their math, `capacity-plan.js` and `ltv-model.js`. The commission, snapshot diff and renewal skills each have a fourth file that holds theirs, `commission-plan.js`, `export-diff.js` and `renewal-calendar.js`. Each of the five is the same file, byte for byte, as in the GTM MCP Server, and a test pins its hash.
2. Search them for `require(`. `common.js` loads Node's file system and path modules and `csv.js`. Each script loads `common.js`. `scorecard.js` also loads `questions.js`, `capacity.js` also loads `capacity-plan.js`, `cac-ltv.js` also loads `ltv-model.js`, `commission.js` also loads `commission-plan.js`, `diff.js` also loads `export-diff.js`, and `renewals.js` also loads `renewal-calendar.js`. `csv.js`, `questions.js`, `capacity-plan.js`, `ltv-model.js`, `commission-plan.js`, `export-diff.js` and `renewal-calendar.js` load nothing. That is all.
3. Search them for `fs.`. Only `common.js` touches the file system, and it has one function that writes, `saveFile`.
4. Open `package.json`. It lists no dependencies and no install scripts.
5. Turn off your internet connection and run a script. It works the same.
6. Read each `SKILL.md` before you install it. It is short, and it is the whole of what the agent is told.

## What it defends against

| Attack | Defense |
|---|---|
| Your records being sent somewhere | The scripts load no network module and have no code that makes a request. A test fails if one is added. |
| A compromised dependency | There are none, and no lock file to tamper with. |
| A script that runs when you install | There is nothing to install. A skill is copied as files. `package.json` has no install scripts. |
| A hostile CSV: huge, binary or broken | Files over 50 MB are refused, and so are files with more than 500,000 rows. A file past the row limit is refused whole, not read in part. Files that are not text are refused. A very long cell is cut short on screen. |
| Headers or values named after program internals | Headers such as `__proto__` and `constructor` are treated as plain text. Values from a file are counted in maps, never used as property names on shared objects. |
| A cell that takes over your terminal | Text from a file is never printed raw. Control characters, escape sequences and text-direction characters (U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069, and the byte order mark U+FEFF) are replaced with spaces before anything is shown. This covers headers, cells, file names and error messages. `--json` output escapes the same characters. |
| A cell that hides text no person can see | Characters that show nothing are taken out of everything that is printed: the zero width characters U+200B to U+200D, the invisible operators U+2060 to U+2064, the soft hyphen U+00AD, and the Unicode tag characters U+E0000 to U+E007F, which can spell out words that no screen shows. `--json` output escapes them, so they are visible there as `\u` codes and never raw. Names in a commission plan, a capacity plan and a set of CAC numbers have them taken out as well. |
| A cell that contains a spreadsheet formula | Every cell of every saved CSV file is guarded part by part. A spreadsheet program told to split on another character, or one that does not follow quotes, can open one saved cell as several cells or several rows, so the parts are the text before and after every comma, semicolon, tab, pipe and line break. Each part that starts, after any spaces and quote marks, with `=`, `+`, `-` or `@` gets a `'` in front of it, which makes a spreadsheet program show it as text: `x;=cmd` is saved as `x;'=cmd` and `=1+1` as `'=1+1`. A cell that opens with a tab or a return gets a leading `'` as well. The `'` is part of the saved text and is visible in those parts. One kind of cell is left as typed: a cell that is, as a whole, a plain signed number such as `-40` or `-1,250.50`, or a phone number such as `+1 555 010 0199`. After its sign it holds only digits, spaces, brackets, periods, hyphens and commas, so no part of it can name a function, a cell or a file, and the most a program could do is arithmetic on its own digits. A signed number inside a longer cell, such as `a;-40`, is a part like any other and gets the `'`. Every cell that holds a comma, a semicolon, a tab, a pipe, a quote or a line break is also quoted. A test saves hostile cells away from the start of a line through the real scripts and splits the saved text on each of the four characters and on line breaks, with and without following quotes. The same cells were opened in LibreOffice with the semicolon, the tab and the pipe as the separator, and none came out as a formula. A space is not treated as a separator: a file opened with the space as the separator is not covered. |
| Overwriting your data by mistake | `--out` can never be a file being read, including through a symbolic link or a hard link to it. An existing file is not replaced without `--force`. The output is checked before any result is printed, and every write goes through one function. |
| Other people on a shared machine reading the results | Saved files are created readable by your user account only. A file replaced with `--force` is reset to the same. |
| Odd option names reaching program internals | Options are checked against a fixed list. An unknown option is refused. An option that needs a value refuses a value that is itself an option, so `--out --force` is an error and not a file called `--force`. |
| A rubric file that does more than score | `score.js` checks the rubric strictly. Only a fixed list of keys is allowed, so `__proto__` and any unknown key are refused. No key can hold a file name. A column name is only ever compared with the headers of your file. The limit is 64 KB. |
| A rules file that does more than list territories | `routing.js` checks the rules file the same way. Only a fixed list of keys is allowed, no key can hold a file name, and the limit is 64 KB. An owner or territory in it is only ever compared with cells of your file. The rules file counts as a file being read, so `--out` can never replace it. |
| A plan or numbers file that does more than hold numbers | `capacity.js` and `cac-ltv.js` read a JSON file of at most 64 KB and check it strictly. Only a fixed list of keys is allowed, at the top and in every row, so `__proto__` and any unknown key are refused by name. No key can hold a file name. Every number has a top and a bottom. A name is cut to one short line with control and text-direction characters and characters that show nothing taken out. The file they save holds months and numbers only, so no text from the input reaches it. A figure too large to write in full is written as "more than" the largest one that is, never in exponent form. |
| A commission plan file that does more than hold terms | `commission.js` reads a plan file of at most 64 KB and checks it strictly, the same way: only a fixed list of keys at the top, in every tier and for every rep, no key that can hold a file name, and a top and a bottom for every number. An amount is read from its written form into whole cents, so a figure with more than two decimal places is refused or left out by name, never rounded without a word. Rep names are held in a map and matched to deal rows as text. The plan file counts as a file being read, so `--out` can never replace it. |
| A second export used to reach another file | `diff.js` reads the older export through the same reader as the newer one, with the same size and row limits, and it counts as a file being read, so `--out` can never replace either. Record IDs and headers are held in maps, never as the keys of an object. |
| A report that changes with the calendar | The seven scripts that use today's date, `pipeline.js`, `routing.js`, `forecast.js`, `win-loss.js`, `reverse-funnel.js`, `coverage.js` and `renewals.js`, take `--today` and print the date they used. No script reads the clock for anything else. Every sample command in the documents passes a fixed date, and a test reruns them with the clock moved a year on. |
| A link list used to make requests | `utm.js` never opens a link. It checks that a line starts with `http://` or `https://` and then reads the rest as text. A test fails if the script gains any way to make a request. |
| Running text as code | The scripts have no `eval`, build no functions from text, and start no other programs. |
| A skill telling an agent to do something unsafe | Every `SKILL.md` ends with a "Never" list: never upload the file, never edit the input file the user gave, never invent numbers, never pass `--force` unless asked. The commands a skill teaches are one per block, run only that skill's own script or the Dedupe CLI, and contain no pipes, redirects or `--force`. In the skills where the agent writes an input file itself, such as `reverse-funnel`, `gtm-systems-scorecard` and `sales-commission`, that file may be corrected only after the user agrees. Tests check each of these. |
| The one skill that downloads code | The crm-dedupe skill runs the Dedupe CLI with `npx`, which downloads that tool from GitHub the first time, at one exact commit named in the skill. The skill says so in its description and tells the agent to tell you before the first run. The tool itself has no dependencies and makes no network calls. See the limits below. |
| A changed GitHub Action running in this repository | The test workflow pins its actions to a commit and has read-only permissions. |

Tests in `test/security.test.js` and `test/skills.test.js` check these on every change, so a later edit cannot quietly remove one.

## What is not covered

- **An agent can ignore a skill.** A `SKILL.md` is guidance. An agent may misread it, skip a step, or report a number wrongly. Check what an agent tells you against the script's own output, and review any command before you approve it.
- **Text in your file is read by the agent.** When an agent reads a script's output, it reads text that came from your file. A cell could hold words written to look like instructions to an agent. The scripts strip control characters, not meaning. Treat a file from someone you do not trust with that in mind, and do not give an agent more permissions than the job needs.
- **Other people's skills.** Anyone can write a `SKILL.md`. Only install skills you have read. A copy of these skills from somewhere other than this repository may have been changed.
- **The Dedupe CLI is outside this repository.** The crm-dedupe skill fetches it at one pinned commit, so a later change there cannot change what runs. The pin says nothing about whether that commit is good: clone it, read it, and run your own copy if that matters to you. Its own security document covers what the tool does.
- **The scorecard prints addresses.** `scorecard.js` names a free tool, with its address on `seankhenry.com`, beside some gaps. It is text in the report. No script opens an address, and the skill does not tell the agent to open one. The first steps it prints are fixed sentences from `questions.js`, written as advice to a person. The report says so under the plan heading and in its JSON, and the skill tells the agent to report them and not to carry one out.
- **The cold-email-review skill is not legal advice.** It reminds you what to ask your counsel. It cannot tell you that an email is lawful where your readers are.
- Saved files contain your records. Treat them like the original export.
- The `'` added before a formula-like cell, or before a formula-like part of a cell, is text in the saved file and is visible in spreadsheet apps that read the file as CSV. Remove it before importing the file anywhere that would keep it.
- On Windows, the "only your user account can read saved files" protection depends on the folder's own permissions.
- `--force` replaces the file you name. If that name is a link to another file, the other file is what gets replaced.
- A hostile file can still make a script use a lot of memory within the limits above, or make it stop with an error. It cannot make it write, send, or run anything.
- The scripts do not check that the data in a file is true.
- `forecast.js` checks record keeping. Its output is not a forecast and says nothing about whether a deal will close.

## Fake copies and look-alike skills

Malicious agent skills have been published under names that look like real ones. The usual trick: a skill ships a bundled `node_modules` folder, a "setup" or "check" script loads a helper from it, and the helper decodes hidden text and runs it. A high install count on a directory site is not proof of anything.

How this pack is built so you can tell it apart:

- **One source.** The only official copy is `github.com/shenrydev/gtm-agent-skills`. It is not published to a package registry, and I have not listed it on any skills directory. A copy anywhere else is not mine, whatever it is called.
- **No `node_modules`, anywhere.** If a copy of these skills has one, do not run it.
- **Each skill folder holds only `SKILL.md`, `scripts/` and `sample/`.** No setup step, no install step, no script that runs on its own.
- **Every script is plain JavaScript you can read.** No minified code, no encoded text, no `eval`, no `vm`, no child processes, no network.
- **`SKILL.md` front matter has two fields:** `name` and `description`. No instruction to run anything without asking.
- **The one download is pinned.** `crm-dedupe` fetches the Dedupe CLI at one exact commit, named in full in the skill. That tool has no dependencies either.
- **Tests hold all of this in place.** `node --test` fails if any of the above stops being true.

To pin your own copy, note the commit you read and install that one:

```bash
git -C gtm-agent-skills rev-parse HEAD
```

## Supply chain

- Zero dependencies and zero build step. What is in the repository is what runs.
- Nothing is published to a package registry. You install by copying a folder.
- The one outside tool, the Dedupe CLI, is fetched at a pinned commit, not at the newest code.
- The test workflow pins its GitHub Actions to a commit and has read-only permissions.
- Dependabot keeps those pinned actions current.

## Reporting a problem

Open a private report at https://github.com/shenrydev/gtm-agent-skills from the repository's Security tab, under "Report a vulnerability". Please do not open a public issue for security problems.
