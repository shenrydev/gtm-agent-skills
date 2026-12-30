# GTM Agent Skills

[![Tests](https://github.com/shenrydev/gtm-agent-skills/actions/workflows/test.yml/badge.svg)](https://github.com/shenrydev/gtm-agent-skills/actions/workflows/test.yml)

Fifteen skills that teach a coding agent common go-to-market operations jobs.

A skill is a folder with a `SKILL.md` file that tells an agent when to do a job and exactly how to do it. Some skills also carry a small script, so the agent runs tested code and reports real numbers, and does not make the arithmetic up.

These work with Claude Code and with other agents that read the `SKILL.md` format. Thirteen of the skills run a script on a file you name. The scripts have no dependencies, make no network calls, and never change your file. You can also run them yourself with no agent at all.

## The fifteen skills

| Skill | What it does | Runs |
|---|---|---|
| [pipeline-hygiene](skills/pipeline-hygiene) | Finds open deals that are stale, past their close date, stuck in a stage, or missing an amount, a next step or an owner. | `pipeline.js` |
| [speed-to-lead-audit](skills/speed-to-lead-audit) | Measures how long leads wait for a first response, with breakdowns by owner, source, day and hour. | `response-times.js` |
| [icp-scoring](skills/icp-scoring) | Scores accounts with a points rubric you write, and shows the reason for every point. | `score.js` |
| [utm-audit](skills/utm-audit) | Checks campaign links for missing, repeated and inconsistently written UTM tags. Never opens a link. | `utm.js` |
| [lead-routing-audit](skills/lead-routing-audit) | Shows leads with no owner, how leads are spread across owners, and leads sitting with an owner outside their territory. | `routing.js` |
| [forecast-check](skills/forecast-check) | Flags commit and best case deals whose record does not support the category. Checks record keeping only. Predicts nothing. | `forecast.js` |
| [territory-balance](skills/territory-balance) | Shows how evenly accounts, and the value on them, are spread across owners or territories, with two plain measures of imbalance. | `balance.js` |
| [win-loss-summary](skills/win-loss-summary) | Summarizes closed deals: win rate by deals and by amount, days to close, loss reasons, and win rate by one column, with small-sample warnings. | `win-loss.js` |
| [funnel-conversion](skills/funnel-conversion) | Counts how many records reached each stage of your funnel and the share that moved on to the next, with a warning on stages with too few records. | `funnel.js` |
| [sales-cycle-length](skills/sales-cycle-length) | Measures days to close for won and lost deals: the median and the 90th percentile, overall and by one column. Flags rows that closed before they were created. | `cycle.js` |
| [reverse-funnel](skills/reverse-funnel) | Works back from a revenue target, your deal size and your stage conversion rates to the count needed at each stage, and the date each must exist by. | `reverse-funnel.js` |
| [pipeline-coverage](skills/pipeline-coverage) | Says whether your open deals are enough to reach a target: the gap, the coverage you have and the coverage your own win rate calls for, the pipeline that cannot close in time, and the new deals still needed. | `coverage.js` |
| [gtm-systems-scorecard](skills/gtm-systems-scorecard) | Walks you through thirty questions about your go-to-market systems, scores six areas, ranks the gaps and writes a 90 day plan. | `scorecard.js` |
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

Six of the scripts use today's date: `pipeline.js`, `routing.js`, `forecast.js`, `win-loss.js`, `reverse-funnel.js` and `coverage.js`. Every command here that runs one of them passes a fixed `--today`, so the output below is the same on any day you run it. A test runs each command exactly as written, and again with the clock moved a year on, and fails if a single character differs.

### pipeline-hygiene

```bash
node skills/pipeline-hygiene/scripts/pipeline.js skills/pipeline-hygiene/sample/opportunities.csv --today 2026-12-15 --limit 3
```

```
File: skills/pipeline-hygiene/sample/opportunities.csv
Deals: 18 (15 open, 3 closed)
Today: 2026-12-15
Columns used: Opportunity Name (name), Stage (stage), Amount (amount), Close Date (close date), Last Activity (last activity), Next Step (next step), Owner (owner), Stage Changed (stage date)
Closed stages: any stage with the whole word "closed", "won" or "lost" in it, such as "7 - Closed Won"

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

### lead-routing-audit

```bash
node skills/lead-routing-audit/scripts/routing.js skills/lead-routing-audit/sample/leads.csv --rules skills/lead-routing-audit/sample/rules.json --by Territory --assign-hours 24 --today 2026-12-15 --limit 4
```

```
File: skills/lead-routing-audit/sample/leads.csv
Leads: 30 (28 with an owner, 2 with none)
Today: 2026-12-15
Columns used: Owner (owner), Territory (territory), Created At (created), Assigned At (assigned), Company (name)
No owner means: an empty owner cell
Rules: skills/lead-routing-audit/sample/rules.json ("Example territories"), 4 owners
An even split is a yardstick, not a target. Routing is often weighted on purpose.

Leads with a problem: 8 of 30 (26.7%)

Problem                             Leads
No owner                                2
Territory not in the owner's rules      5
Took over 24 hours to assign            2
A lead with two problems is counted in both lines.
Could not read: 1 assigned date. Those cells were not used.

Spread across owners: 28 leads with an owner, 5 owners. An even split is 5.6 each.
Owner           Leads  Share       From even  Median to assign
Juniper Vale       12  42.9%  +6.4 (+114.3%)             2 min
Marisol Quince      6  21.4%    +0.4 (+7.1%)           1.5 min
Otto Fenwick        5  17.9%   -0.6 (-10.7%)            17 min
Bram Thistle        4  14.3%   -1.6 (-28.6%)        8 h 34 min
Pip Larkin          1   3.6%   -4.6 (-82.1%)          2 d 16 h
From even is the number of leads above or below an even split, then the same as a share of the even split.

Spread inside each Territory. The even split is between the owners who hold leads there.
Territory  Owner           Leads   Share  Even split      From even
West       Juniper Vale        8   88.9%         4.5  +3.5 (+77.8%)
           Otto Fenwick        1   11.1%         4.5  -3.5 (-77.8%)
East       Marisol Quince      5   62.5%         2.7  +2.3 (+87.5%)
           Juniper Vale        2   25.0%         2.7  -0.7 (-25.0%)
           Bram Thistle        1   12.5%         2.7  -1.7 (-62.5%)
Central    Otto Fenwick        4   66.7%           2   +2 (+100.0%)
           Juniper Vale        1   16.7%           2    -1 (-50.0%)
           Pip Larkin          1   16.7%           2    -1 (-50.0%)
North      Bram Thistle        3  100.0%           3       0 (0.0%)
(empty)    Juniper Vale        1  100.0%           1       0 (0.0%)
South      Marisol Quince      1  100.0%           1       0 (0.0%)

Territory against the rules: 26 leads checked, 21 with an owner who covers the territory, 5 without.
Owner           Checked  Outside their territories
Juniper Vale         11                  3 (27.3%)
Marisol Quince        6                  1 (16.7%)
Otto Fenwick          5                  1 (20.0%)
Bram Thistle          4                   0 (0.0%)
Not checked: 1 lead with no territory value.
Not checked: leads whose owner is not in the rules: Pip Larkin (1)
Territories that no owner in the rules covers: South (1)

Time from created to assigned: 26 leads with both times
Median: 2 min
90th percentile: 18 h 10 min
Longest: 2 d 16 h
Left out of the times: 1 lead has an owner and no assigned time.
Dates are read as written. No time zone change.

Flagged rows (most problems first, then file order)
  row 17     Quillfeather Schools | Otto Fenwick | West
             Territory West is not in the rules for Otto Fenwick (Central). The rules give it to Juniper Vale; Took 1 d 10 h to assign
  row 7      Embergate Kitchens | Juniper Vale | East
             Territory East is not in the rules for Juniper Vale (West). The rules give it to Marisol Quince, Bram Thistle
  row 10     Fernhollow Outfitters | (no owner) | North
             No owner, created 7 days ago
  row 13     Mossgiel Hardware | Juniper Vale | Central
             Territory Central is not in the rules for Juniper Vale (West). The rules give it to Otto Fenwick
...and 4 more flagged rows. Use --limit or --out to see them all.
```

The rules are a small JSON file you write, listing the territories each owner usually covers. The sample is at [skills/lead-routing-audit/sample/rules.json](skills/lead-routing-audit/sample/rules.json):

```json
{
  "name": "Territories, first draft",
  "owners": [
    { "owner": "Ada Example", "territories": ["West", "Mountain"] },
    { "owner": "Bo Example", "territories": ["East"] }
  ]
}
```

- An even split is a yardstick, not a target. Routing is often weighted on purpose, and the script cannot know that.
- `--rules` can also be a CSV with an Owner column and a Territory column. Without `--rules` the territory check does not run. An owner who is not in the rules is not checked.
- `--by` shows the spread inside each value of a column, and can be given up to 3 times.
- `--assign-hours 24` flags leads that took longer than that to be assigned. There is no default limit.
- `--unassigned "Unassigned,Lead Queue"` names owner values that mean no owner.
- `--today` fixes the date used to say how long a lead has had no owner.
- `--out flagged-leads.csv` saves every flagged row with a "Problems" column.

### forecast-check

```bash
node skills/forecast-check/scripts/forecast.js skills/forecast-check/sample/opportunities.csv --today 2026-12-15 --period-end 2026-12-31 --limit 4
```

```
File: skills/forecast-check/sample/opportunities.csv
Deals: 22 (20 open, 2 closed)
Today: 2026-12-15
Period ends: 2026-12-31
Columns used: Forecast Category (forecast category), Opportunity Name (name), Stage (stage), Amount (amount), Close Date (close date), Last Activity (last activity), Next Step (next step), Owner (owner), Probability (probability)
Closed stages: any stage with the whole word "closed", "won" or "lost" in it, such as "7 - Closed Won"
Categories read as: commit = commit, committed, commitment; best case = best case, bestcase, best, upside; pipeline = pipeline, pipe; omitted = omitted, omit, excluded, not included
Stage order: Qualification (10), Discovery (25), Proposal (50), Negotiation (75). Worked out from the median of the probability column for each stage.
Early for a commit deal: Qualification, Discovery. Those are the stages under 50. That limit is a setting, not a standard. Change it with --commit-probability, or give your own order with --stages.
This checks record keeping only. It does not predict which deals will close.

Commit deals with a problem: 5 of 9 (55.6%)
Commit amount on those deals: 135,000 of 293,000 (46.1%)
Best case deals with a problem: 3 of 6 (50.0%)
Best case amount on those deals: 40,000 of 87,750.5 (45.6%)

Category     Deals    Amount      Flagged  Amount flagged
Commit           9   293,000            5         135,000
Best case        6  87,750.5            3          40,000
Pipeline         2    34,000  not checked
Omitted          1    16,000  not checked
Other value      1     7,500  not checked
No category      1     8,000  not checked
Other values in the category column: "Stretch" (1). If one of them means commit or best case, say so with --commit or --best-case.

Problem                           Commit  Amount  Best case  Amount
Close date in the past                 1  32,000          1   9,000
Close date after the period ends       1  40,000          1  31,000
No close date                          1  23,000          0       0
Commit in an early stage               2  40,000
No activity in over 30 days            1  32,000          1   9,000
No activity date                       0       0          0       0
No next step                           1  32,000          1   9,000
No amount                              0       0          1       0
A deal with two problems is counted in both lines.
Could not read: 1 close date on open deals. Those cells were not checked.

Owner                Commit  Commit flagged    Best case  Best case flagged
Bram Thistle    118,000 (3)      63,000 (2)   46,500 (2)              0 (0)
Otto Fenwick     46,000 (2)      46,000 (2)    9,000 (1)          9,000 (1)
Juniper Vale     84,500 (2)           0 (0)   31,000 (2)         31,000 (2)
Marisol Quince   44,500 (2)      26,000 (1)  1,250.5 (1)              0 (0)
Each cell is the amount, then the number of deals in brackets.

Worst rows (commit first, then most problems, then largest amount)
  row 3      Commit | Tidewater Looms expansion | Proposal | Otto Fenwick | 32,000
             Close date 2026-11-30 is in the past; No activity in 74 days; No next step
  row 10     Commit | Hollowbrook Dairy renewal | Negotiation | Bram Thistle | 40,000
             Close date 2027-01-15 is after the period ends on 2026-12-31
  row 4      Commit | Bluefin Cabinetry new logo | Discovery | Marisol Quince | 26,000
             Commit in an early stage (Discovery)
  row 18     Commit | Kettlecreek Brewing renewal | Negotiation | Bram Thistle | 23,000
             No close date
...and 4 more flagged rows. Use --limit or --out to see them all.
```

- This checks record keeping only. It does not predict which deals will close, and the amount flagged is not an estimate of what will slip.
- Only commit and best case deals are checked. Other categories are totalled.
- `--today` fixes the date to measure from. `--period-end` is the last day of the period you are forecasting. Without it, close dates after the period are not checked.
- `--stages "Qualification,Discovery,Proposal,Negotiation"` gives your stage order, and `--commit-from Proposal` names the earliest stage that supports commit. Without `--stages`, the order is worked out only when the file has a probability column, and the script prints what it worked out.
- `--commit "Commit,Likely"` and `--best-case "Upside,Probable"` name the values that mean each category in your file.
- The limits of 30 days without activity and a probability of 50 are settings, not standards.
- `--out flagged-forecast.csv` saves every flagged row with its problems.

### territory-balance

```bash
node skills/territory-balance/scripts/balance.js skills/territory-balance/sample/accounts.csv --value Employees --value Pipeline
```

```
File: skills/territory-balance/sample/accounts.csv
Accounts: 25 (23 with an owner, 2 with none)
Columns used: Owner (owner), Employees (value), Pipeline (value)
No owner means: an empty owner cell
An even split is a yardstick, not a target. Books are often weighted on purpose.

Accounts across owners: 23 accounts with an owner, 5 owners. An even split is 4.6 each.
Owner           Accounts  Share  From even
Juniper Vale           9  39.1%       +4.4
Marisol Quince         5  21.7%       +0.4
Otto Fenwick           5  21.7%       +0.4
Bram Thistle           3  13.0%       -1.6
Pip Larkin             1   4.3%       -3.6
Most: Juniper Vale, 9 (39.1%)
Fewest: Pip Larkin, 1 (4.3%)
Most to fewest: 9 to 1
Out of place: 22.6%

Employees across owners: 6,360 in total. An even split is 1,272 each.
Owner           Employees  Share  From even  Per account
Marisol Quince      3,545  55.7%     +2,273          709
Juniper Vale        2,190  34.4%       +918        243.3
Otto Fenwick          460   7.2%       -812           92
Bram Thistle          130   2.0%     -1,142         43.3
Pip Larkin             35   0.6%     -1,237           35
Most: Marisol Quince, 3,545 (55.7%)
Fewest: Pip Larkin, 35 (0.6%)
Most to fewest: 101.3 to 1
Out of place: 50.2%
Not counted in Employees: 1 cell that is not a number. Those accounts still count as accounts.
Employees on accounts with no owner: 72. It is not in the total above.

Pipeline across owners: 552,000 in total. An even split is 110,400 each.
Owner           Pipeline  Share  From even  Per account
Juniper Vale     227,000  41.1%   +116,600     25,222.2
Marisol Quince   191,500  34.7%    +81,100       38,300
Otto Fenwick      88,000  15.9%    -22,400       17,600
Bram Thistle      39,000   7.1%    -71,400       13,000
Pip Larkin         6,500   1.2%   -103,900        6,500
Most: Juniper Vale, 227,000 (41.1%)
Fewest: Pip Larkin, 6,500 (1.2%)
Most to fewest: 34.9 to 1
Out of place: 35.8%
Not counted in Pipeline: 2 empty cells. Those accounts still count as accounts.
Pipeline on accounts with no owner: 13,500. It is not in the total above.

From even is how far an owner is above or below an even split.
Most to fewest is the largest total divided by the smallest. 1 to 1 is even.
Out of place is the share that would have to change owner for every owner to hold the same. 0.0% is even.
With fewer than 10 accounts per owner, moving a few accounts changes these numbers a lot.
```

- `--owner Territory` compares another column. The owner column is guessed and printed.
- `--value` names a number column to total per owner, and can be given up to 5 times. Without it only accounts are counted.
- "Most to fewest" is the largest owner's total divided by the smallest owner's. "Out of place" is the share that would have to change owner for every owner to hold the same.
- An even split is a yardstick, not a target. Books are often weighted on purpose, and the script cannot know that.
- `--unassigned "Unassigned,House"` names owner values that mean no owner.
- `--out balance.csv` saves one row per owner with every count and share.

### win-loss-summary

```bash
node skills/win-loss-summary/scripts/win-loss.js skills/win-loss-summary/sample/opportunities.csv --today 2026-12-15 --by Source
```

```
File: skills/win-loss-summary/sample/opportunities.csv
Deals: 42 (18 won, 20 lost, 2 not closed, 2 left out)
Today: 2026-12-15
Period: every close date up to 2026-12-15
Columns used: Stage (outcome), Amount (amount), Close Date (close date), Created Date (created), Loss Reason (loss reason), Source (group)
Won means: any value with the word "won" in it, unless "not" or "no" comes before it
Lost means: any value with the word "lost" in it
Left out: 2 won or lost deals (1 with a close date that could not be read, 1 closed after the period). Every number below is for the other 38.
This describes deals that already closed. It does not predict the next one.

Win rate by deals: 47.4% (18 won of 38 closed)
Win rate by amount: 46.2% (408,500 won of 883,500 closed)

Days from created to closed
Outcome  Deals  Average  Median  Shortest  Longest
Won         18     49.2    46.5        21       78
Lost        19     74.1      68        31      122
Left out of the days: 1 with no created date.

Loss reasons: 20 lost deals
Reason              Lost  Share of lost   Amount
No decision            6          30.0%  149,000
Price                  6          30.0%   87,000
Timing                 2          10.0%   94,000
(no reason given)      2          10.0%   72,000
Chose a competitor     2          10.0%   50,500
Missing feature        2          10.0%   22,500

Win rate by Source
Source    Closed  Won  Lost  Win rate  Won amount  By amount
Inbound       12    6     6     50.0%     101,000      40.7%
Outbound      12    3     9     25.0%      74,000      22.9%
Referral       8    6     2     75.0%     166,500      78.2%  small sample
Event          3    1     2     33.3%      23,000      45.1%  small sample
Partner        3    2     1     66.7%      44,000      90.7%  small sample
Small sample: 3 values have under 10 closed deals. Do not rank on those rates.
```

- `--today` is the last day counted. `--from` and `--to` set a range of close dates, and `--days 90` counts the 90 days up to `--today`.
- `--by` shows the win rate for each value of one column, such as Source or Owner.
- `--won "Closed Won,Signed"` and `--lost "Closed Lost,Disqualified"` name the values that mean each outcome.
- `--min-sample` sets how many closed deals a rate needs before it is shown without a warning. The default of 10 is a setting, not a standard.
- `--out counted-deals.csv` saves every counted deal with "Outcome" and "Cycle days" columns.
- This describes deals that already closed. It does not predict the next one.

### funnel-conversion

```bash
node skills/funnel-conversion/scripts/funnel.js skills/funnel-conversion/sample/opportunities.csv --stages Qualification,Discovery,Proposal,Negotiation
```

```
File: skills/funnel-conversion/sample/opportunities.csv
Records: 40 (20 open, 5 won, 14 lost, 1 left out)
Stage order: Qualification, Discovery, Proposal, Negotiation, then Won
Columns used: Stage (stage), Stage Before Lost (lost at)
Won means: any value with the word "won" in it, unless "not" or "no" comes before it
Lost means: any value with the word "lost" in it
Period: not applied. Records of every created date are counted.
Left out: 1 record (1 with a stage that is not in --stages). Every number below is for the other 39.
Not placed: On Hold (1). Add a stage to --stages to count it.
A record is counted in its stage and in every stage before it. Open records can still move on, so a rate is the share so far.

Stage          Reached  Open here  Lost here  Moved on  To next stage
Qualification       39          7          7        25          64.1%
Discovery           25          6          3        16          64.0%
Proposal            16          5          2         9          56.3%
Negotiation          9          2          2         5          55.6%  small sample
Won                  5
Small sample: 1 stage has under 10 records. One record moves that rate a lot. Do not rely on it.

Qualification to won: 12.8% (5 won of 39 that reached Qualification)

Lost records: 12 placed by the Stage Before Lost column.
Counted in the first stage only: 2 lost records (2 with that cell empty). That pulls the first rate down a little and the later rates up.
```

- `--stages` is needed. It lists your open stages in order, earliest first. Won is added as the last step. Run the script without it to see the stage values in the file.
- A record is counted in its own stage and in every stage before it. "To next stage" is the records that reached the next stage divided by the records that reached this one.
- Open records can still move on, so a rate is the share so far, not a final one. `--from` and `--to` count only records created between two days, so you can look at an older group that has mostly settled.
- `--lost-at` names the column that says which stage a lost record was in. A lost record with no known stage is counted in the first stage only, and the report says how many.
- `--min-sample` sets how many records a stage needs before its rate is shown without a warning. The default of 10 is a setting, not a standard.
- `--out placed-records.csv` saves every placed record with "Status" and "Furthest stage" columns.

### sales-cycle-length

```bash
node skills/sales-cycle-length/scripts/cycle.js skills/sales-cycle-length/sample/opportunities.csv --by Segment
```

```
File: skills/sales-cycle-length/sample/opportunities.csv
Deals: 43 (37 counted, 2 flagged, 1 left out, 3 not closed)
Columns used: Stage (outcome), Created Date (created), Close Date (close date), Opportunity Name (name), Segment (group)
Won means: any value with the word "won" in it, unless "not" or "no" comes before it, or the value "win"
Lost means: any value with the word "lost" in it, or the value "loss"
Period: not applied. Deals of every close date are counted.
Left out: 1 won or lost deal (1 with no created date).
Days are whole days from the created date to the close date. This describes deals that already closed.

Days to close
Outcome       Deals  Median  90th percentile  Shortest  Longest
Won              20      38               78        12      131
Lost             17      63              143        20      176
Won and lost     37      48              120        12      176

Days to close by Segment
Segment     Outcome  Deals  Median  90th percentile  Shortest  Longest
SMB         Won         11      25               41        12       58
            Lost         6      36               52        20       52  small sample
Mid-Market  Won          6      48               71        35       71  small sample
            Lost         7      70              110        48      110  small sample
Enterprise  Won          3      96              131        78      131  small sample
            Lost         4   131.5              176        88      176  small sample
Small sample: 5 lines have under 10 deals. A few deals move those numbers a lot. Do not compare on them.

Close date before created date: 2 rows. Left out of the days. Check those dates in the CRM.
  row 4   Lost  created 2026-05-02  closed 2026-04-11  Juniper Hollow Veterinary Group pilot
  row 13  Won   created 2026-08-27  closed 2026-08-18  Stonebridge Logistics new logo
```

- Days are whole days from the created date to the close date. Open deals are not counted.
- The median is the middle deal. The 90th percentile is the nearest rank: the smallest number of days that at least 90% of the deals are at or below.
- `--by` shows the days for each value of one column, such as Segment or Owner, won and lost apart.
- A row with a close date before its created date is listed and left out of every number.
- `--from` and `--to` count only deals closed between two days. `--won` and `--lost` name the values that mean each outcome.
- `--min-sample` sets how many deals a line needs before it is shown without a warning. The default of 10 is a setting, not a standard.
- `--out counted-deals.csv` saves every counted and flagged deal with "Outcome", "Days to close" and "Problem" columns.

### reverse-funnel

```bash
node skills/reverse-funnel/scripts/reverse-funnel.js skills/reverse-funnel/sample/funnel.csv --target 500000 --deal-size 18000 --period quarter --start 2027-01-01 --reps 4 --today 2026-12-28
```

```
File: skills/reverse-funnel/sample/funnel.csv
Today: 2026-12-28
Columns used: Stage (stage), Conversion Rate (rate), Days To Next (days)
Target: 500,000 in one quarter. Average deal size: 18,000.
Period: 2027-01-01 to 2027-03-31 (90 days)
Deals needed: 28. 500,000 / 18,000 = 27.7778, rounded up to 28 because part of a deal cannot be closed.
Full cycle: 96 days from Lead to Closed won
Each count is rounded up on its own from its exact figure. This is arithmetic on the rates given, not a forecast.

Stage           Rate to next  Needed  Per month  Per week  Per rep  Create by
Lead                     25%   2,526      841.8     194.3    631.4  2026-12-25  Already in the past, and before the period starts
Qualified lead           40%     632      210.5      48.6    157.9  2026-12-30  Before the period starts
Meeting                  50%     253       84.2      19.5     63.2  2027-01-09
Opportunity              22%     127       42.1       9.8     31.6  2027-01-30
Closed won                        28        9.3       2.2        7  2027-03-31
Per rep divides the count for the whole period evenly across 4 reps.

Warnings: 3
  The full cycle is 96 days and the period is 90 days long. Lead volume created on the first day of the period cannot close inside it.
  Must exist before the period starts on 2027-01-01: Lead (by 2026-12-25) and Qualified lead (by 2026-12-30). Volume created inside the period is too late for these at the stage lengths given.
  Create by date already in the past: Lead (2026-12-25). Whatever did not exist by then cannot close inside the period at the stage lengths given.
```

- The file has one row for each stage of your funnel, earliest first, with the share that moves on to the next stage and, if you know it, the days that step takes. The last row is the stage where a deal is won.
- `--target` and `--deal-size` are needed. Deals needed is one divided by the other, rounded up, with the division shown.
- Each count is the count at the next stage divided by the rate between them. It starts from the exact deals figure, and each count is rounded up on its own, so a shown count times a shown rate can be off by one from the next shown count.
- `--start` is the first day of the period, and `--period` is `month`, `quarter` or `year`. "Create by" is the last day of the period less the days from that stage to the won deal. A date that has passed, or that falls before the period starts, is flagged.
- A blank rate or a rate of 0% never gives a wrong number. The stages that depend on it show `n/a`, and the report says which rate is missing.
- `--reps` adds a per rep column. `--out stage-counts.csv` saves one row for each stage with the exact figure behind each count.
- The math is the same as the [Reverse Funnel Calculator](https://github.com/shenrydev/reverse-funnel-calculator), a browser tool by the same author. This sample is that tool's example at its main rates, and a test holds the numbers to it. The script leaves out the calculator's split by source, its sensitivity table and its what-if.

### pipeline-coverage

```bash
node skills/pipeline-coverage/scripts/coverage.js skills/pipeline-coverage/sample/open-deals.csv --target 1000000 --closed-won 380000 --win-rate 25 --cycle-days 40 --avg-deal 35000 --period-end 2027-03-31 --today 2027-02-15 --stage-rates Discovery=10,Qualified=15,Proposal=25,Negotiation=45,Contract=70
```

```
File: skills/pipeline-coverage/sample/open-deals.csv
Today: 2027-02-15
Period ends: 2027-03-31 (in 44 days)
Columns used: Amount (amount), Stage (stage), Close date (close date), Created date (created), Owner (owner), Deal (name)
Rows: 40 (40 open deals, 0 left out as closed, 0 skipped)
Win rate: 25%. Stage rates: Discovery 10%, Qualified 15%, Proposal 25%, Negotiation 45%, Contract 70%
Sales cycle: 40 days

Short by 221,950. You need 26 more deals created by 2027-02-19.

Measure                                           Value
Target                                            1,000,000
Closed won so far                                 380,000
Gap to target                                     620,000
Open pipeline                                     1,469,000 in 40 deals
Cannot close in time                              225,000 in 6 deals
Usable pipeline                                   1,244,000
Coverage you have (usable pipeline / gap)         2.0x
Coverage you need (1 / win rate)                  4.0x at a 25% win rate
Weighted pipeline (by stage)                      398,050
Expected landing (closed won + weighted)          778,050
Short of target by                                221,950
New pipeline needed                               887,800
New deals needed                                  26 at 35,000 each
Last day to create a deal that can close in time  2027-02-19 (in 4 days)
The coverage you need is 1 divided by your win rate. The "3x" rule of thumb is only right at a 33.3% win rate. Yours is below that, so you need more than 3x.

Cannot close in time: 6 deals, 225,000. Left out of usable pipeline.
  Close date after the period ends: 6 deals, 225,000

Stage        Deals  Open pipeline  Usable pipeline  Win rate  Weighted
Discovery        9        251,000          134,000       10%    13,400
Qualified       10        328,000          252,000       15%    37,800
Proposal        10        427,000          395,000       25%    98,750
Negotiation      7        304,000          304,000       45%   136,800
Contract         4        159,000          159,000       70%   111,300

What is still to close is split evenly across the owners in the file. Coverage is usable pipeline divided by that share.
Owner   Deals  Open pipeline  Usable pipeline  Weighted  Still to close  Coverage  Expected gap
Priya      10        413,000          321,000   105,400         155,000      2.1x        49,600
Avery      10        372,000          330,000   111,500         155,000      2.1x        43,500
Mateo      10        355,000          305,000   104,800         155,000      2.0x        50,200
Jordan     10        329,000          288,000    76,350         155,000      1.9x        78,650

Deals to check: 5 (3 with a close date that has passed, 1 with no close date, 1 with no amount). They stay in usable pipeline. A deal with no amount counts as zero.
  row 7   Close date has passed  Example deal 06 | Proposal | Avery
  row 11  No amount              Example deal 10 | Qualified | Avery
  row 21  No close date          Example deal 20 | Proposal | Jordan
  row 26  Close date has passed  Example deal 25 | Qualified | Priya
  row 37  Close date has passed  Example deal 36 | Proposal | Mateo
```

- `--target`, `--win-rate` and `--period-end` are needed. `--closed-won` is what has closed so far, `--cycle-days` is your average sales cycle and `--avg-deal` is your average deal size.
- The coverage you need is 1 divided by your own win rate. At 25% that is 4.0x. The "3x" rule of thumb is only right at a 33.3% win rate.
- A deal cannot close in time when its close date is after the period ends, or when its created date plus the average cycle is after the period ends. Those deals are left out of usable pipeline.
- `--stage-rates` gives a win rate for a stage. A stage that is not listed uses `--win-rate`. New pipeline is always worked out at the overall win rate, because a deal that does not exist yet has no stage.
- A row in a stage named closed, won or lost is left out, since it is not open pipeline. A row with an amount or a date that cannot be read is skipped. The report counts both.
- Amounts and dates are read by the calculator's rules, so the same file gives the same totals there, here and in the `pipeline_coverage` tool of the GTM MCP Server. A test checks this on a file of mixed formats. An amount may carry a currency sign or a three letter code, spaces or apostrophes between groups, and either decimal mark: `$12,500.00`, `12 500`, `1.250,50`, `EUR 2000`. A percent such as `25%`, a negative amount or an amount in brackets is not read. A date may be `2027-03-09`, `2027/03/09`, `3/9/2027`, `3.9.27`, `9 Mar 2027` or `March 9, 2027`, and a time after it is ignored.
- For a date written as two numbers and a year, the day comes first only when a first number in the file is above 12 and no second number is. Otherwise the month comes first. When no date settles it, the report says the dates were read month first. `--day-first` reads the day first whatever the file shows.
- Deals to check stay in usable pipeline: a close date that has passed, no close date, or no amount.
- `--out counted-deals.csv` saves every open deal with "Counted as", "Win rate %", "Weighted amount" and "To check" columns.
- The math is the same as the [Pipeline Coverage Calculator](https://github.com/shenrydev/pipeline-coverage-calculator), a browser tool by the same author. This sample is that tool's 40 example deals, with one stage renamed, and a test holds the numbers to it. This is an estimate from your own numbers, not a forecast.

### gtm-systems-scorecard

With the skill installed, ask the agent to run the scorecard. It asks the thirty questions one area at a time, writes your answers to a new file, and scores them. The answers of a made-up company are included. These are the first lines of its report:

```bash
node skills/gtm-systems-scorecard/scripts/scorecard.js skills/gtm-systems-scorecard/sample/answers.csv
```

```
File: skills/gtm-systems-scorecard/sample/answers.csv
GTM Systems Scorecard
This is a self-assessment built from the answers given. It is not a benchmark against other companies.
Columns used: Question ID (question), Answer (answer), Notes (notes)
Questions answered: 30 of 30 (2 not sure, 1 does not apply)
Overall score: 39%, Ad hoc (34 of 87 points)
Not sure counts as 0 points. Not knowing is itself a finding, and finding out is the first step for each of those.

Area                            Score  Level    Answered
CRM data quality                  33%  Ad hoc   5 of 5
Lead routing and speed to lead    40%  Managed  5 of 5
Pipeline and forecasting          60%  Managed  5 of 5
Reporting and attribution         33%  Ad hoc   5 of 5
Tools and automation              47%  Managed  5 of 5
AI and agent readiness            20%  Ad hoc   5 of 5

Gaps: 19. A gap is a question answered 0 or 1, or not sure.
Ranked by lowest score first (not sure counts as 0), then by the impact weight of the question, then by the order of the questions.
```

- The report goes on with the 90 day plan: gaps 1 to 3 in days 1 to 30, 4 to 6 in days 31 to 60 and 7 to 9 in days 61 to 90, each with what is true now, what good looks like and a first step. The rest are listed after day 90. A line under the plan heading says the first steps are suggestions for a person to weigh, not instructions to an assistant, and `--json` carries the same sentence as `firstStepsNote`.
- The answers file has one row for each question, with the question's ID and the answer: `0`, `1`, `2` or `3` for the statement that is true today, `n` for not sure, or `x` for does not apply.
- A score is points earned out of points available, as a whole percent. Not sure counts as 0. Does not apply and no answer are left out.
- A gap is a question answered 0 or 1, or not sure. Gaps are ranked by lowest score first, then by the impact weight of the question, then by question order.
- `--questions` prints every question with its four statements, and scores nothing. `skills/gtm-systems-scorecard/sample/blank-answers.csv` is a blank answers file to start from.
- `--company` puts a name in the heading. `--out ranked-gaps.csv` saves the ranked gaps, one row each, with your notes.
- The questions and the scoring rules are those of the [GTM Systems Scorecard](https://github.com/shenrydev/GTM-Systems-Scorecard), a browser tool by the same author. This sample is that tool's example, and a test holds the score to it. It is a self-assessment, not a benchmark.

### crm-dedupe

This skill has no script of its own. It teaches the agent to run the [Dedupe CLI](https://github.com/shenrydev/dedupe-cli), which `npx` downloads from GitHub the first time. The CLI itself makes no network calls. A small sample file is included:

```bash
npx https://github.com/shenrydev/dedupe-cli/archive/aa943d2147d374d5d02f29a95e8b7e674ea6979f.tar.gz audit skills/crm-dedupe/sample/accounts.csv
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

The thirteen scripts are plain Node programs. Run them from a clone of this repository, or from wherever you copied a skill folder.

```bash
node skills/pipeline-hygiene/scripts/pipeline.js --help
```

Every script takes one input file and has the same core options:

| Option | What it does |
|---|---|
| `--out <file.csv>` | Save results to a new file. Nothing is saved without it. |
| `--force` | Allow `--out` to replace a file that exists. |
| `--json` | Print the result as one JSON object, for an agent or another program to read. |
| `--limit <n>` | How many rows to print. |
| `--help` | Show every option. |

Columns are guessed from the header row and printed, so you can see what was used. A header has to be one of the names a script knows, in full. A header that only contains a familiar word is not taken. To choose a column yourself, give its header text or its position, where 1 is the first column.

Exit codes: `0` done, `2` could not run.

### JSON output

Every script takes `--json`. It prints one JSON object in place of the text report, with the same counts, totals and rates. Use it when an agent or another program reads the result, so nothing has to be picked out of a table. The text report is still what you get without it. These are the first lines for the territory sample:

```bash
node skills/territory-balance/scripts/balance.js skills/territory-balance/sample/accounts.csv --json
```

```json
{
  "file": "skills/territory-balance/sample/accounts.csv",
  "columns": {
    "owner": "Owner",
    "values": []
  },
  "unassignedValues": [],
  "accounts": 25,
  "withOwner": 23,
  "noOwner": 2,
  "owners": 5,
  "measures": [
    {
      "measure": "Accounts",
      "total": 23,
      "owners": 5,
      "evenSplit": 4.6,
      "most": {
        "owner": "Juniper Vale",
        "total": 9,
        "share": 39.1
      },
      "fewest": {
        "owner": "Pip Larkin",
```

- Every object has `file`, and `saved`, which is the `--out` path or `null`.
- In `balance.js`, `win-loss.js` and `funnel.js` a rate or share is a number of percent with one decimal place, such as `39.1`. `coverage.js` gives a coverage ratio with one decimal place, and `scorecard.js` gives a score as a whole percent. `reverse-funnel.js` gives each count with the exact figure it was rounded up from. The other scripts give the counts behind each percentage.
- A time is a number of minutes or days, not written out as "2 h 5 min".
- Text from your file is escaped, so the output is safe to print to a terminal.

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
- Dates are read in two forms: `2026-03-09` and `3/9/2026`, each with an optional time. Other forms, such as "March 9", a two-digit year or a spreadsheet day count, are counted as unreadable and left out. `3/4/2026` is read month first unless you pass `--day-first`. `coverage.js` reads more forms and works the order out from the file. See its section above.
- No time zones are applied. If two timestamp columns come from systems in different zones, the gap between them is off by that difference.
- Amounts are read with a comma as the thousands mark and a period as the decimal mark. `coverage.js` also reads a comma as the decimal mark and a currency code. Currencies are not converted. Totals over a file that mixes currencies mean nothing.
- `pipeline.js`, `routing.js`, `forecast.js` and `coverage.js` count days from `--today`, and `win-loss.js` counts no deal closed after it. `reverse-funnel.js` uses it only to say that a create by date has passed, and only when you give `--start`. Leave it out and they use your machine's date and say so on the "Today" line.
- `pipeline.js` knows only what the export holds. It cannot tell whether a deal is real.
- `response-times.js` cannot see a call or message that was never logged in the file.
- `score.js` adds up points you chose. It does not learn from outcomes and does not predict who will buy.
- `routing.js` shows where leads went, not why. It cannot tell a planned weighting from a broken rule, and an owner with no leads at all is not in the file to be counted.
- `balance.js` shows where accounts sit, not why. It cannot tell a planned weighting from a lopsided book, and an owner with no accounts at all is not in the file to be counted.
- `win-loss.js` counts what the records say. A loss reason is whatever was typed in, a small group gives a rate that one deal can swing, and a past win rate is not a forecast.
- `funnel.js` counts where records stand in the export. It assumes a record passed through every stage before its own, so a skipped stage or a record moved back is not seen. Open records can still move on, and a lost record with no known stage is counted in the first stage only.
- `cycle.js` counts days between the created date and the close date as the records hold them. A created date reset by an import, or a deal opened late in the CRM, makes a cycle look shorter than it was. A past cycle length is not a forecast.
- `reverse-funnel.js` is arithmetic on the rates you give. It treats every deal as the average size, every stage as taking its average days and every rate as fixed. It knows nothing about pipeline you already have. A funnel has 2 to 8 stages.
- `coverage.js` assumes the future closes like the past. One win rate and one cycle length stand in for every deal, a row is left out as closed by its stage name alone, and the owner table does not know what each owner has already closed.
- `scorecard.js` scores the answers it is given. It cannot check that an answer is true, it has no data about any other company, and its ranking uses fixed weights that may not match your priorities.
- `forecast.js` checks whether a record supports its forecast category. It is not a forecast. A tidy record can still be a deal that does not close.
- `utm.js` does not check that a link loads, where it leads, or what your reporting tool does with a value. It flags placeholder values in curly braces as unusual characters.
- The cold-email-review skill is a checklist applied by a language model. It can miss things. It cannot verify a claim, check deliverability, or tell you an email is lawful.
- A skill is instructions, and an agent can depart from instructions. Check the numbers an agent reports against the script's own output.

## Development

```bash
node --test
```

There is no build step and nothing to install. The shared helpers `csv.js` and `common.js` are copied into each skill that has a script, so each folder works alone. A test fails if the copies differ. The scorecard skill also carries `questions.js`, a file of its thirty questions that holds data and loads nothing.

## More free GTM tools

This is one of a series of open source tools. Each one is free, has no signup, and keeps your data on your machine.

| Tool | What it does | Code |
|---|---|---|
| [Speed-to-Lead Calculator](https://seankhenry.com/tools/speed-to-lead-calculator) | How fast your team answers new leads, and what the delay costs. Runs in the browser. | [Source](https://github.com/shenrydev/speed-to-lead-calculator) |
| [CRM Dedupe Auditor](https://seankhenry.com/tools/crm-dedupe-auditor) | Finds likely duplicate records in a CRM export and says why each pair matched. Runs in the browser. | [Source](https://github.com/shenrydev/crm-dedupe-auditor) |
| [Rev Share and Payout Calculator](https://seankhenry.com/tools/rev-share-payout-calculator) | Partner payouts, tiers, holds and statements from one file. Runs in the browser. | [Source](https://github.com/shenrydev/rev-share-payout-calculator) |
| [Dedupe CLI](https://seankhenry.com/tools/dedupe-cli) | The duplicate finder as a terminal command, with merge plans and cleaned files. | [Source](https://github.com/shenrydev/Dedupe-CLI) |
| [GTM MCP Server](https://seankhenry.com/tools/gtm-mcp-server) | A read-only local MCP server with tools for CRM exports. | [Source](https://github.com/shenrydev/GTMMCPserver) |
| [RevOps Plugin for Claude Code](https://seankhenry.com/tools/revops-plugin) | The skills, an analyst agent and the server in one install. | [Source](https://github.com/shenrydev/RevOpspluginforClaudeCode) |
| [Awesome GTM Engineering](https://seankhenry.com/tools/awesome-gtm-engineering) | A curated list of open source GTM tools, with the license on every entry. | [Source](https://github.com/shenrydev/awesome-gtm-engineering) |
| [Agent Guardrail Starter](https://seankhenry.com/tools/agent-guardrail-starter) | A plan, limits, approval, a receipt and an undo between an automated agent and changes to your CRM records. | [Source](https://github.com/shenrydev/agent-guardrail-starter) |
| [GTM Systems Scorecard](https://seankhenry.com/tools/gtm-systems-scorecard) | Grades your go-to-market systems across six areas and ranks your own gaps. Runs in the browser. | [Source](https://github.com/shenrydev/GTM-Systems-Scorecard) |
| [ICP Account Scorer](https://seankhenry.com/tools/icp-account-scorer) | Scores every account in a CSV from 0 to 100 against your ideal customer profile, with a tier and the reasons. Runs in the browser. | [Source](https://github.com/shenrydev/ICP-account-scorer) |
| [Reverse Funnel Calculator](https://seankhenry.com/tools/reverse-funnel-calculator) | Works back from a revenue target to the deals, meetings and leads it takes, and the date each must exist by. Runs in the browser. | [Source](https://github.com/shenrydev/reverse-funnel-calculator) |
| [Pipeline Coverage Calculator](https://seankhenry.com/tools/pipeline-coverage-calculator) | Whether you have enough pipeline to hit the number, and how much more you need if you do not. Runs in the browser. | [Source](https://github.com/shenrydev/pipeline-coverage-calculator) |

Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Built by [Sean Henry](https://seankhenry.com/tools). The duplicate finder that the crm-dedupe skill runs is the [Dedupe CLI](https://github.com/shenrydev/dedupe-cli).
