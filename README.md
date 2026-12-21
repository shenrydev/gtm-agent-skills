# GTM Agent Skills

[![Tests](https://github.com/shenrydev/gtm-agent-skills/actions/workflows/test.yml/badge.svg)](https://github.com/shenrydev/gtm-agent-skills/actions/workflows/test.yml)

Six skills that teach a coding agent common go-to-market operations jobs.

A skill is a folder with a `SKILL.md` file that tells an agent when to do a job and exactly how to do it. Some skills also carry a small script, so the agent runs tested code and reports real numbers, and does not make the arithmetic up.

These work with Claude Code and with other agents that read the `SKILL.md` format. Four of the skills run a script on a file you name. The scripts have no dependencies, make no network calls, and never change your file. You can also run them yourself with no agent at all.

## The six skills

| Skill | What it does | Runs |
|---|---|---|
| [pipeline-hygiene](skills/pipeline-hygiene) | Finds open deals that are stale, past their close date, stuck in a stage, or missing an amount, a next step or an owner. | `pipeline.js` |
| [speed-to-lead-audit](skills/speed-to-lead-audit) | Measures how long leads wait for a first response, with breakdowns by owner, source, day and hour. | `response-times.js` |
| [icp-scoring](skills/icp-scoring) | Scores accounts with a points rubric you write, and shows the reason for every point. | `score.js` |
| [utm-audit](skills/utm-audit) | Checks campaign links for missing, repeated and inconsistently written UTM tags. Never opens a link. | `utm.js` |
| [crm-dedupe](skills/crm-dedupe) | Finds and merges duplicate records with the [Dedupe CLI](https://github.com/shenrydev/dedupe-cli). | the CLI, through `npx` |
| [cold-email-review](skills/cold-email-review) | Reviews an outbound email against a checklist and returns a rewrite. | nothing, text only |

Every sample company, person, link and number in this repository is made up.

## Install

You need [Node.js](https://nodejs.org) 20 or newer for the skills that run a script. Nothing else. There is nothing to build and no packages to install.

Get a copy:

```bash
git clone https://github.com/shenrydev/gtm-agent-skills.git
```

```bash
cd gtm-agent-skills
```

To make every skill available to you in all your projects, copy the folders into your personal skills folder:

```bash
mkdir -p ~/.claude/skills
```

```bash
cp -R skills/* ~/.claude/skills/
```

To install one skill only, copy that one folder. Each folder works alone:

```bash
cp -R skills/pipeline-hygiene ~/.claude/skills/
```

To share the skills with everyone who works in one project, copy them into that project. Run these two from the project's folder, with the path to your copy of this repository:

```bash
mkdir -p .claude/skills
```

```bash
cp -R /path/to/gtm-agent-skills/skills/* .claude/skills/
```

Start a new agent session after copying. Then ask in plain words, such as "check my pipeline in deals.csv" or "review this cold email". The agent picks the skill from its description.

Read a skill before you install it. A `SKILL.md` is instructions that your agent will follow. That is true of these and of any others you find.

## Try it

Each command below runs on the bundled sample file from the root of this repository. The output shown is what the script prints for that sample. The figures are examples from made-up data and say nothing about any real team.

### pipeline-hygiene

```bash
node skills/pipeline-hygiene/scripts/pipeline.js skills/pipeline-hygiene/sample/opportunities.csv --today 2026-12-15 --limit 3
```

```
File: skills/pipeline-hygiene/sample/opportunities.csv
Deals: 18 (15 open, 3 closed)
Today: 2026-12-15
Columns used: Opportunity Name (name), Stage (stage), Amount (amount), Close Date (close date), Last Activity (last activity), Next Step (next step), Owner (owner), Stage Changed (stage date)
Closed stages: any stage that starts with "Closed", or is "Won" or "Lost"

Open deals with a problem: 8 of 15 (53.3%)
Amount on those deals: 142,500 of 317,750.5 open

Problem                      Deals   Amount
No activity in over 30 days      4  108,500
No activity date                 1   22,000
Close date in the past           3   68,500
No close date                    1   12,000
No amount                        2        0
No next step                     3   68,500
No owner                         1   27,500
In one stage over 60 days        4  108,500
A deal with two problems is counted in both lines.
Could not read: 1 close date on open deals. Those cells were not checked.

Owner           Open  Flagged  Amount flagged
Bram Thistle       3        2          62,000
Otto Fenwick       3        2          41,000
Juniper Vale       5        2          12,000
(no owner)         1        1          27,500
Marisol Quince     3        1               0

Worst rows (most problems first, then largest amount)
  row 6      Larkspur Print Works upgrade | Proposal | (no owner) | 27,500
             No activity in 87 days; Close date 2026-11-14 is in the past; No next step; No owner; In this stage for 167 days
  row 3      Tidewater Looms expansion | Proposal | Otto Fenwick | 32,000
             No activity in 74 days; Close date 2026-10-31 is in the past; No next step; In this stage for 123 days
  row 13     Thimbleberry Cafe Group | Discovery | Otto Fenwick | 9,000
             No activity in 56 days; Close date 2026-12-05 is in the past; No next step; In this stage for 75 days
...and 5 more flagged rows. Use --limit or --out to see them all.
```

- `--today` fixes the date to measure from, so the same file gives the same answer later. Without it the script uses your machine's date and says so.
- `--stale-days` and `--stage-days` change the two limits. The defaults of 30 and 60 days are settings, not standards.
- `--closed "Closed Won,Closed Lost"` names the stages that mean a deal is closed.
- `--out flagged.csv` saves every flagged row with a "Problems" column.

### speed-to-lead-audit

```bash
node skills/speed-to-lead-audit/scripts/response-times.js skills/speed-to-lead-audit/sample/leads.csv --by Owner --limit 3
```

```
File: skills/speed-to-lead-audit/sample/leads.csv
Leads: 28
Columns used: Created At (created), First Response At (first response)
Clock: every hour of every day
Dates: read as written, month first for dates like 3/4/2026. No time zone change.
Left out: 1 row (1 with a response time that could not be read). Every number below is for the other 27.

Answered: 24 of 27 (88.9%)
Never answered: 3
Median response: 31 min
90th percentile: 1 d 17 h
Within 5 minutes: 10 of 27 leads (37.0%)
Median and 90th percentile are for answered leads. The share within target counts every lead, answered or not.

By Owner        Leads  Answered  Never       Median  Within 5 min
Bram Thistle        7         4      3  17 h 16 min      0 (0.0%)
Juniper Vale        7         7      0        3 min     6 (85.7%)
Otto Fenwick        7         7      0   1 h 15 min      0 (0.0%)
Marisol Quince      6         6      0        4 min     4 (66.7%)

By day of arrival  Leads  Answered  Never      Median  Within 5 min
Monday                 8         8      0      50 min     3 (37.5%)
Tuesday                6         5      1       4 min     3 (50.0%)
Wednesday              4         3      1       4 min     2 (50.0%)
Thursday               3         3      0  2 h 45 min     1 (33.3%)
Friday                 3         3      0       8 min     1 (33.3%)
Saturday               2         1      1    1 d 22 h      0 (0.0%)
Sunday                 1         1      0  22 h 2 min      0 (0.0%)

By hour of arrival  Leads  Answered  Never       Median  Within 5 min
06:00 to 08:59          2         2      0      3.5 min    2 (100.0%)
09:00 to 11:59         11        10      1       16 min     4 (36.4%)
12:00 to 14:59          6         6      0       21 min     3 (50.0%)
15:00 to 17:59          6         5      1  18 h 10 min     1 (16.7%)
18:00 to 20:59          1         1      0  13 h 25 min      0 (0.0%)
21:00 to 23:59          1         0      1          n/a      0 (0.0%)

Slowest answered leads
  row 23     2 d 16 h    2026-12-11 16:40 | Otto Fenwick
  row 24     1 d 22 h    2026-12-12 10:05 | Marisol Quince
  row 13     1 d 17 h    2026-12-08 17:55 | Bram Thistle

Never answered (oldest first)
  row 10     2026-12-08 10:50 | Bram Thistle
  row 17     2026-12-09 22:10 | Bram Thistle
  row 25     2026-12-12 15:30 | Bram Thistle
```

The same file on a working-week clock, where only 9:00 to 17:00 on Monday to Friday counts. These are the first lines of the output:

```bash
node skills/speed-to-lead-audit/scripts/response-times.js skills/speed-to-lead-audit/sample/leads.csv --business-hours 9-17 --weekdays --limit 0
```

```
File: skills/speed-to-lead-audit/sample/leads.csv
Leads: 28
Columns used: Created At (created), First Response At (first response)
Clock: 9:00 to 17:00, Monday to Friday. Time outside that is not counted.
Dates: read as written, month first for dates like 3/4/2026. No time zone change.
Left out: 1 row (1 with a response time that could not be read). Every number below is for the other 27.

Answered: 24 of 27 (88.9%)
Never answered: 3
Median response: 4 min
90th percentile: 2 h 35 min
Within 5 minutes: 13 of 27 leads (48.1%)
```

- `--target 15` changes the target from the default of 5 minutes.
- `--by` can be given up to 5 times, such as `--by Owner --by Source`.
- `--minutes "Response Minutes"` uses a ready-made minutes column in place of two dates.
- `--out leads-timed.csv` saves every lead with its response minutes and a status.
- Dates are read as written. No time zone is applied.

### icp-scoring

```bash
node skills/icp-scoring/scripts/score.js skills/icp-scoring/sample/accounts.csv --rubric skills/icp-scoring/sample/rubric.json --limit 3
```

```
File: skills/icp-scoring/sample/accounts.csv
Accounts: 16
Rubric: skills/icp-scoring/sample/rubric.json ("Example fit score"), 8 rules, 3 tiers
Name column: Account Name
The points and cutoffs come from the rubric. They are the judgment of whoever wrote it, not a prediction.

Tier     Score           Accounts  Share
A        80 or more             5  31.3%
B        50 to under 80         4  25.0%
C        0 to under 50          6  37.5%
No tier  under 0                1   6.3%
Scores: lowest -10, median 57.5, highest 100

Rule                          Points  Accounts that met it
Industry we sell to most         +30             7 (43.8%)
Has crews on the road            +25             8 (50.0%)
50 to 500 employees              +20             9 (56.3%)
Over 500 employees               +10             2 (12.5%)
In a country we serve            +10            13 (81.3%)
Notes mention route planning     +10             3 (18.8%)
Has a website on file             +5            14 (87.5%)
Fewer than 20 employees          -15             2 (12.5%)
Could not read Employees as a number in 1 row. The number rules on that column gave those rows no points.

Top accounts (highest score first)
  row 8       100  A        Embergate Kitchens
             Industry we sell to most (+30); Has crews on the road (+25); 50 to 500 employees (+20); In a country we serve (+10); Notes mention route planning (+10); Has a website on file (+5)
  row 2        90  A        Copperleaf Freight
             Industry we sell to most (+30); Has crews on the road (+25); 50 to 500 employees (+20); In a country we serve (+10); Has a website on file (+5)
  row 17       90  A        Marrowfield Joinery
             Industry we sell to most (+30); Has crews on the road (+25); 50 to 500 employees (+20); In a country we serve (+10); Has a website on file (+5)
...and 13 more accounts. Use --limit or --out to see them all.
```

The rubric is a small JSON file you write. The sample is at [skills/icp-scoring/sample/rubric.json](skills/icp-scoring/sample/rubric.json):

```json
{
  "name": "Fit score, first draft",
  "rules": [
    { "label": "Industry we sell to most", "column": "Industry", "test": "one_of", "values": ["Logistics", "Construction"], "points": 30 },
    { "label": "50 to 500 employees", "column": "Employees", "test": "between", "min": 50, "max": 500, "points": 20 },
    { "label": "Has a website on file", "column": "Website", "test": "is_filled", "points": 5 }
  ],
  "tiers": [
    { "name": "A", "min": 40 },
    { "name": "B", "min": 20 },
    { "name": "C", "min": 0 }
  ]
}
```

- Tests: `equals`, `one_of`, `contains`, `at_least`, `at_most`, `between`, `is_filled`, `is_empty`.
- The score is the sum of the points of the rules an account meets. The points are your judgment. This is not a trained model and it predicts nothing.
- `--out scored.csv` saves every account with Score, Tier and Reasons columns.

### utm-audit

```bash
node skills/utm-audit/scripts/utm.js skills/utm-audit/sample/links.csv --limit 4
```

```
File: skills/utm-audit/sample/links.csv
Links: 17 (column URL)
Links are read as text only. None was opened.

Links with a problem: 12 of 17 (70.6%)

Problem                                    Links
No UTM tags at all                             1
Missing utm_source                             1
Missing utm_medium                             1
Missing utm_campaign                           2
A tag appears more than once                   1
Tag name not in lower case                     1
Value has a space or an unusual character      1
Value written differently on other links       3
utm_medium not on the allowed list             2
Not a web link                                 1
A link with two problems is counted in both lines.

Values written more than one way
  utm_source: "newsletter" (5), "Newsletter" (1). They differ by letter case.
  utm_medium: "email" (5), "Email" (1). They differ by letter case.
  utm_medium: "paid_social" (2), "paid-social" (1). They differ by separator.
  utm_campaign: "welcome_series" (1), "welcome-series" (1). They differ by separator.

Values in use
  utm_source: newsletter (5), social_ads (3), search_ads (2), Newsletter (1), banner (1), flyer (1), tidewater (1)
  utm_medium: email (5), cpc (2), paid_social (2), Email (1), banner (1), paid-social (1), partner (1), qr (1)
  utm_campaign: demo_q4 (3), spring_show (2), winter_guide_2026 (2), brand (1), customer_stories (1), route_webinar (1), routes (1), welcome-series (1), welcome_series (1)
Allowed utm_medium values (the default list. Replace it with --mediums): email, cpc, paid_social, organic_social, social, display, affiliate, referral, partner, video, sms, event, print, qr

Rows with problems
  row 4      https://www.copperleaf.example/start?utm_source=Newsletter&utm_medium=Email&utm_campaign=welcome_series
             utm_source "Newsletter" is written "newsletter" on other links; utm_medium "Email" is written "email" on other links
  row 5      https://www.copperleaf.example/start?utm_source=newsletter&utm_medium=email&utm_campaign=welcome-series
             utm_campaign "welcome-series" is written "welcome_series" on other links
  row 7      https://www.copperleaf.example/demo?utm_source=social_ads&utm_medium=paid-social&utm_campaign=demo_q4
             utm_medium "paid-social" is written "paid_social" on other links; utm_medium "paid-social" is not on the allowed list
  row 8      https://www.copperleaf.example/demo?utm_source=social_ads&utm_medium=paid_social&utm_campaign=demo_q4&utm_con…
             utm_content value "video 15s" has a space
...and 8 more. Use --limit or --out to see them all.
```

- The file can be a CSV with a column of links, or a text file with one link per line.
- `--mediums email,cpc,paid_social` replaces the default allowed list with your own.
- `--out utm-problems.csv` saves every link that has a problem.
- Links are read as text. The script has no code that could open one.

### crm-dedupe

This skill has no script of its own. It teaches the agent to run the [Dedupe CLI](https://github.com/shenrydev/dedupe-cli), which `npx` downloads from GitHub the first time. The CLI itself makes no network calls. A small sample file is included:

```bash
npx github:shenrydev/dedupe-cli audit skills/crm-dedupe/sample/accounts.csv
```

```
File: skills/crm-dedupe/sample/accounts.csv
Records: 12
Matching on: Account Name (name), Website (website), Billing Email (email), Phone (phone)

Duplicate groups: 3 (2 strong, 1 to review)
Records in a group: 6 (50.0% of the file)
Extra records if every group were merged: 3

Group 1. Strong match. 2 records
  Why: Same website: copperleaf.example; Same phone: 5550100141; Same name: copperleaf freight
  row 2       keep   Copperleaf Freight | https://www.copperleaf.example | accounts@copperleaf.example | (555) 010-0141
  row 4       merge  Copperleaf Freight, Inc. | copperleaf.example/about | 555.010.0141

Group 2. Strong match. 2 records
  Why: Same email: office@tidewaterlooms.example; Same name: tidewater looms
  row 3       keep   Tidewater Looms | tidewaterlooms.example | office@tidewaterlooms.example | 555-010-0142
  row 7       merge  Tidewater Looms LLC | OFFICE@tidewaterlooms.example

Group 3. Needs review. 2 records
  Why: Same phone: 5550100148
  row 9       keep   Hollowbrook Dairy Co-op | hollowbrook.example | ap@hollowbrook.example | 555-010-0148
  row 12      merge  Hollowbrook Feed and Seed | 555-010-0148
```

The skill then covers `check` for a list you are about to import, `clean --merge` for a cleaned copy with a file of the rows that were removed, and `trend` for comparing two exports.

### cold-email-review

No script. With the skill installed, paste an email or a sequence and ask for a review. A made-up sequence with problems left in on purpose is at [skills/cold-email-review/sample/sequence.md](skills/cold-email-review/sample/sequence.md).

The agent answers under four headings: what works, what to change, a rewritten version, and what it could not verify. It adds no claims or numbers of its own, and it raises compliance points as things to check with your counsel, not as legal advice.

## Use the scripts without an agent

The four scripts are plain Node programs. Run them from a clone of this repository, or from wherever you copied a skill folder.

```bash
node skills/pipeline-hygiene/scripts/pipeline.js --help
```

Every script takes one input file and has the same core options:

| Option | What it does |
|---|---|
| `--out <file.csv>` | Save results to a new file. Nothing is saved without it. |
| `--force` | Allow `--out` to replace a file that exists. |
| `--json` | Print the result as JSON, for another program to read. |
| `--limit <n>` | How many rows to print. |
| `--help` | Show every option. |

Columns are guessed from the header row and printed, so you can see what was used. A header has to be one of the names a script knows, in full. A header that only contains a familiar word is not taken. To choose a column yourself, give its header text or its position, where 1 is the first column.

Exit codes: `0` done, `2` could not run.

## Privacy and safety

- Your file stays on your machine. The scripts load only Node's file system and path modules. They have no network code.
- A script never changes the file it reads.
- A script writes only when you pass `--out`, only to that path, never over a file it is reading, and never over an existing file unless you pass `--force`.
- Saved files are created so that only your user account can read them.
- Text from your file is cleaned of terminal control characters before it is printed.
- In a saved CSV, a cell that a spreadsheet would run as a formula gets a leading `'` so it shows as text.
- No dependencies, no install scripts, no telemetry, no account.
- The one exception to "no network" is the crm-dedupe skill. It asks the agent to run `npx`, which downloads the Dedupe CLI from GitHub the first time. The skill tells the agent to say so before it runs.

Tests enforce each of these. See [SECURITY.md](SECURITY.md).

## Limits

- The scripts read CSV files, comma, semicolon, tab or pipe separated, saved as UTF-8. They do not read .xlsx. `utm.js` also reads a plain text file of links.
- Files up to 50 MB and 500,000 rows. A larger file is refused, not read in part.
- They read exports. They do not connect to your CRM and cannot change it.
- Blank rows are skipped. Row numbers count the rows that are not blank, with the header as row 1, so they match your spreadsheet when it has no blank rows.
- Dates are read in two forms: `2026-03-09` and `3/9/2026`, each with an optional time. Other forms, such as "March 9", a two-digit year or a spreadsheet day count, are counted as unreadable and left out. `3/4/2026` is read month first unless you pass `--day-first`.
- No time zones are applied. If two timestamp columns come from systems in different zones, the gap between them is off by that difference.
- Amounts are read with a comma as the thousands mark and a period as the decimal mark. Currencies are not converted. Totals over a file that mixes currencies mean nothing.
- `pipeline.js` knows only what the export holds. It cannot tell whether a deal is real.
- `response-times.js` cannot see a call or message that was never logged in the file.
- `score.js` adds up points you chose. It does not learn from outcomes and does not predict who will buy.
- `utm.js` does not check that a link loads, where it leads, or what your reporting tool does with a value. It flags placeholder values in curly braces as unusual characters.
- The cold-email-review skill is a checklist applied by a language model. It can miss things. It cannot verify a claim, check deliverability, or tell you an email is lawful.
- A skill is instructions, and an agent can depart from instructions. Check the numbers an agent reports against the script's own output.

## Development

```bash
node --test
```

There is no build step and nothing to install. The shared helpers `csv.js` and `common.js` are copied into each skill that has a script, so each folder works alone. A test fails if the copies differ.

## License

[MIT](LICENSE). Built by [Sean Henry](https://seankhenry.com/tools). The duplicate finder that the crm-dedupe skill runs is the [Dedupe CLI](https://github.com/shenrydev/dedupe-cli).
