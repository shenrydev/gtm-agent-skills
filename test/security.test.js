// Guards the promises in SECURITY.md so a later change cannot quietly break them.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const csv = require("../skills/pipeline-hygiene/scripts/csv.js");

const root = path.join(__dirname, "..");
const read = (name) => fs.readFileSync(path.join(root, name), "utf8");
const SKILLS = {
  "pipeline-hygiene": { script: "pipeline.js", sample: "opportunities.csv", extra: ["--today", "2026-12-15"] },
  "speed-to-lead-audit": { script: "response-times.js", sample: "leads.csv", extra: ["--by", "Owner"] },
  "icp-scoring": { script: "score.js", sample: "accounts.csv", extra: ["--rubric", path.join(root, "skills", "icp-scoring", "sample", "rubric.json")] },
  "utm-audit": { script: "utm.js", sample: "links.csv", extra: [] },
  "lead-routing-audit": { script: "routing.js", sample: "leads.csv", extra: ["--rules", path.join(root, "skills", "lead-routing-audit", "sample", "rules.json"), "--today", "2026-12-15"] },
  "forecast-check": { script: "forecast.js", sample: "opportunities.csv", extra: ["--today", "2026-12-15", "--period-end", "2026-12-31"] },
  "territory-balance": { script: "balance.js", sample: "accounts.csv", extra: ["--value", "Employees"] },
  "win-loss-summary": { script: "win-loss.js", sample: "opportunities.csv", extra: ["--today", "2026-12-15", "--from", "2026-07-01"] },
  "funnel-conversion": { script: "funnel.js", sample: "opportunities.csv", extra: ["--stages", "Qualification,Discovery,Proposal,Negotiation"] },
  "sales-cycle-length": { script: "cycle.js", sample: "opportunities.csv", extra: ["--min-sample", "5"] },
  "reverse-funnel": { script: "reverse-funnel.js", sample: "funnel.csv", extra: ["--target", "500000", "--deal-size", "18000", "--start", "2027-01-01", "--today", "2026-12-28"] },
  "pipeline-coverage": { script: "coverage.js", sample: "open-deals.csv", extra: ["--target", "1000000", "--win-rate", "25", "--period-end", "2027-03-31", "--today", "2027-02-15", "--cycle-days", "40"] },
  "gtm-systems-scorecard": { script: "scorecard.js", sample: "answers.csv", extra: [] },
  "sales-capacity": { script: "capacity.js", sample: "capacity-plan.json", extra: [] },
  "cac-payback-ltv": { script: "cac-ltv.js", sample: "unit-economics.json", extra: [] },
  "sales-commission": { script: "commission.js", sample: "deals.csv", extra: ["--plan", path.join(root, "skills", "sales-commission", "sample", "plan.json")] },
  "snapshot-diff": { script: "diff.js", sample: "after.csv", extra: ["--before", path.join(root, "skills", "snapshot-diff", "sample", "before.csv")] },
  "renewal-calendar": { script: "renewals.js", sample: "renewals.csv", extra: ["--today", "2027-02-15", "--notice-days", "60"] },
};
// The two calculators read a small JSON file of numbers, not a table. Their
// limit is 64 KB, and no text from the file reaches the file they save.
const NUMBERS_ONLY = ["sales-capacity", "cac-payback-ltv"];
// A file that one script loads beside the two helpers. It loads nothing itself:
// the scorecard's questions, the math of each of the two calculators, and the
// math or logic of the commission, snapshot diff and renewal scripts.
const DATA = {
  "gtm-systems-scorecard": "questions.js",
  "sales-capacity": "capacity-plan.js",
  "cac-payback-ltv": "ltv-model.js",
  "sales-commission": "commission-plan.js",
  "snapshot-diff": "export-diff.js",
  "renewal-calendar": "renewal-calendar.js",
};
const NAMES = Object.keys(SKILLS);
const sources = NAMES.flatMap((name) => ["csv.js", "common.js", SKILLS[name].script].concat(DATA[name] || []).map((file) => `skills/${name}/scripts/${file}`));
const CONTROL = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/;
const ESC = "\u001b";

function runSkill(name, ...argv) {
  const { run } = require(path.join(root, "skills", name, "scripts", SKILLS[name].script));
  const out = [];
  const err = [];
  const code = run(argv, { out: (line) => out.push(line), err: (line) => err.push(line) });
  return { code, out: out.join("\n"), err: err.join("\n") };
}

const samplePath = (name) => path.join(root, "skills", name, "sample", SKILLS[name].sample);

function tempDir(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "gtm-sec-"));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  return dir;
}

// Every file in the repository except the git folder.
function allFiles(dir, list) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    if (entry.name === ".git" || entry.name === "node_modules") return;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) allFiles(full, list);
    else list.push(full);
  });
  return list;
}

test("there are no dependencies, no install scripts and no lock file", () => {
  const pkg = JSON.parse(read("package.json"));
  assert.equal(pkg.name, "gtm-agent-skills");
  assert.equal(pkg.version, "0.7.0");
  assert.equal(pkg.private, false);
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
  assert.equal(pkg.optionalDependencies, undefined);
  assert.equal(pkg.peerDependencies, undefined);
  assert.equal(pkg.bin, undefined);
  assert.deepEqual(pkg.scripts, { test: "node --test" });
  assert.equal(pkg.engines.node, ">=20");
  assert.equal(pkg.repository.url, "git+https://github.com/shenrydev/gtm-agent-skills.git");
  ["package-lock.json", "yarn.lock", "pnpm-lock.yaml", "node_modules"].forEach((name) => assert.equal(fs.existsSync(path.join(root, name)), false, name));
});

test("the scripts are exactly the sixty files the security document lists", () => {
  const found = allFiles(path.join(root, "skills"), [])
    .filter((file) => /\.(c|m)?js$/.test(file))
    .map((file) => path.relative(root, file).split(path.sep).join("/"))
    .sort();
  assert.deepEqual(found, sources.slice().sort());
  assert.equal(found.length, 60);
  const security = read("SECURITY.md");
  NAMES.forEach((name) => assert.ok(security.includes("`" + SKILLS[name].script + "`"), `SECURITY.md does not list ${SKILLS[name].script}`));
  assert.ok(security.includes("`common.js`") && security.includes("`csv.js`"));
  Object.values(DATA).forEach((file) => assert.ok(security.includes("`" + file + "`"), `SECURITY.md does not list ${file}`));
});

test("the scripts only load the file system and path modules, their own two helpers and one file of questions or math", () => {
  sources.forEach((file) => {
    const code = read(file);
    const loaded = Array.from(code.matchAll(/require\(\s*["']([^"']+)["']\s*\)/g), (found) => found[1]);
    const base = path.basename(file);
    const skill = file.split("/")[1];
    if (base === DATA[skill]) assert.deepEqual(loaded, [], `${file} loads ${loaded}`);
    else if (base === SKILLS[skill].script && DATA[skill]) assert.deepEqual(loaded, ["./common.js", "./" + DATA[skill]], `${file} loads ${loaded}`);
    else if (base === "csv.js") assert.deepEqual(loaded, [], `${file} loads ${loaded}`);
    else if (base === "common.js") assert.deepEqual(loaded, ["node:fs", "node:path", "./csv.js"]);
    else assert.deepEqual(loaded, ["./common.js"], `${file} loads ${loaded}`);
    assert.doesNotMatch(code, /require\(\s*[^"'\s]/, `${file} loads a module by a computed name`);
    assert.equal((code.match(/\brequire\b/g) || []).length, loaded.length + (/require\.main === module/.test(code) ? 1 : 0), `${file} uses require in another way`);
    assert.doesNotMatch(code, /\bimport\s*\(|\bimport\s+|module\.constructor|process\.mainModule|createRequire/, `${file} loads code another way`);
  });
});

test("the scripts cannot reach the network, run programs, or run text as code", () => {
  const banned = [
    /\bfetch\s*\(/,
    /XMLHttpRequest|WebSocket|EventSource|sendBeacon|navigator\./,
    /node:(http|https|http2|net|tls|dgram|dns|child_process|worker_threads|vm|cluster|inspector|repl|module|os|zlib|crypto)/,
    /["'](http|https|http2|net|tls|dgram|dns|child_process|worker_threads|vm|cluster|inspector|repl|module)["']/,
    /\beval\s*\(/,
    /new\s+Function\b|\bFunction\s*\(/,
    /setTimeout\s*\(\s*["'`]|setInterval\s*\(\s*["'`]/,
    /process\.env/,
    /process\.binding|process\.dlopen|process\.kill|process\.chdir/,
    /\bnew\s+URL\b|\bURL\s*\(/,
    /\bexec(Sync|File|FileSync)?\s*\(\s*["'`]|\bspawn(Sync)?\s*\(/,
  ];
  sources.forEach((file) => {
    const code = read(file);
    banned.forEach((pattern) => assert.doesNotMatch(code, pattern, `${file} matches ${pattern}`));
  });
});

test("the only file system calls are in common.js, and only one function writes", () => {
  sources.forEach((file) => {
    const code = read(file);
    const calls = code.match(/\bfs\.\w+/g) || [];
    if (path.basename(file) !== "common.js") {
      assert.deepEqual(calls, [], `${file} touches the file system`);
      assert.doesNotMatch(code, /\bpath\.\w+\(/, `${file} builds paths`);
      return;
    }
    const writes = code.match(/fs\.(write|append|rm|unlink|rename|copyFile|cp|mkdir|mkdtemp|chmod|chown|symlink|link|truncate|ftruncate|utimes|createWriteStream|open)\w*/g) || [];
    assert.deepEqual(writes, ["fs.writeFileSync", "fs.chmodSync"]);
    assert.deepEqual(Array.from(new Set(calls)).sort(), ["fs.chmodSync", "fs.existsSync", "fs.readFileSync", "fs.realpathSync", "fs.statSync", "fs.writeFileSync"]);
    // Both writes sit inside saveFile.
    const saveFile = code.slice(code.indexOf("function saveFile("), code.indexOf("function saveCsv("));
    assert.equal((saveFile.match(/fs\.(writeFileSync|chmodSync)/g) || []).length, 2);
    assert.match(saveFile, /flag: options\.force \? "w" : "wx", mode: 0o600/);
    assert.match(saveFile, /const resolved = guardOutput\(target, session\);/);
  });
});

NAMES.forEach((name) => {
  const skill = SKILLS[name];
  const args = (input) => [input].concat(skill.extra);

  test(`${name}: never writes without --out, and never changes its input`, (t) => {
    const dir = tempDir(t);
    const input = path.join(dir, skill.sample);
    fs.copyFileSync(samplePath(name), input);
    const before = fs.readFileSync(input);
    const stamp = fs.statSync(input).mtimeMs;
    assert.equal(runSkill(name, ...args(input)).code, 0);
    assert.equal(runSkill(name, ...args(input), "--json").code, 0);
    assert.deepEqual(fs.readdirSync(dir), [skill.sample]);
    assert.ok(fs.readFileSync(input).equals(before));
    assert.equal(fs.statSync(input).mtimeMs, stamp);
  });

  test(`${name}: --out never replaces the input or an existing file by accident`, { skip: process.platform === "win32" }, (t) => {
    const dir = tempDir(t);
    const input = path.join(dir, skill.sample);
    fs.copyFileSync(samplePath(name), input);
    const before = fs.readFileSync(input);

    const onInput = runSkill(name, ...args(input), "--out", input, "--force");
    assert.equal(onInput.code, 2);
    assert.match(onInput.err, /is a file being read/);
    const link = path.join(dir, "link.csv");
    fs.symlinkSync(input, link);
    assert.equal(runSkill(name, ...args(input), "--out", link, "--force").code, 2);
    const hard = path.join(dir, "hard.csv");
    fs.linkSync(input, hard);
    assert.equal(runSkill(name, ...args(input), "--out", hard, "--force").code, 2);
    assert.ok(fs.readFileSync(input).equals(before));

    const existing = path.join(dir, "existing.csv");
    fs.writeFileSync(existing, "keep me", { mode: 0o644 });
    const blocked = runSkill(name, ...args(input), "--out", existing);
    assert.equal(blocked.code, 2);
    assert.match(blocked.err, /already exists\. Use --force to replace it\./);
    assert.equal(blocked.out, "", "nothing is reported when the save cannot happen");
    assert.equal(fs.readFileSync(existing, "utf8"), "keep me");
    assert.equal(runSkill(name, ...args(input), "--out", existing, "--force").code, 0);
    assert.notEqual(fs.readFileSync(existing, "utf8"), "keep me");
    // A replaced file is reset to owner-only, and a new one is created that way.
    assert.equal(fs.statSync(existing).mode & 0o777, 0o600);
    const fresh = path.join(dir, "fresh.csv");
    assert.equal(runSkill(name, ...args(input), "--out", fresh).code, 0);
    assert.equal(fs.statSync(fresh).mode & 0o777, 0o600);
    // A link that points nowhere is not followed to create a file elsewhere.
    const dangling = path.join(dir, "dangling.csv");
    fs.symlinkSync(path.join(dir, "elsewhere.csv"), dangling);
    assert.equal(runSkill(name, ...args(input), "--out", dangling).code, 2);
    assert.equal(fs.existsSync(path.join(dir, "elsewhere.csv")), false);
    assert.equal(runSkill(name, ...args(input), "--out", "-").code, 2);
  });

  test(`${name}: option names cannot reach built-in object properties`, () => {
    ["--__proto__", "--constructor", "--toString", "--hasOwnProperty", "--valueOf"].forEach((option) => {
      const result = runSkill(name, ...args(samplePath(name)), option, "x");
      assert.equal(result.code, 2);
      assert.match(result.err, /Unknown option/);
    });
    const swallowed = runSkill(name, ...args(samplePath(name)), "--out", "--force");
    assert.equal(swallowed.code, 2);
    assert.match(swallowed.err, /--out needs a value, but --force is an option/);
    assert.equal(fs.existsSync(path.join(process.cwd(), "--force")), false);
  });

  test(`${name}: refuses folders, binary files, oversized files and files past the row limit`, (t) => {
    const dir = tempDir(t);
    assert.match(runSkill(name, ...args(dir)).err, /is not a file/);
    const binary = path.join(dir, "binary.csv");
    fs.writeFileSync(binary, Buffer.from([0x4e, 0x61, 0x6d, 0x65, 0x00, 0x01, 0x02, 0x0a, 0x41, 0x0a]));
    const refused = runSkill(name, ...args(binary));
    assert.equal(refused.code, 2);
    assert.match(refused.err, /is not plain text/);
    const huge = path.join(dir, "huge.csv");
    const handle = fs.openSync(huge, "w");
    fs.ftruncateSync(handle, 50 * 1024 * 1024 + 1);
    fs.closeSync(handle);
    const tooBig = runSkill(name, ...args(huge));
    assert.equal(tooBig.code, 2);
    assert.match(tooBig.err, NUMBERS_ONLY.includes(name) ? /is over 64 KB/ : /is over 50 MB/);
    assert.equal(runSkill(name, ...args("-")).code, 2);
  });
});

test("a file with more than 500,000 rows is refused, not read in part", (t) => {
  const dir = tempDir(t);
  const table = path.join(dir, "long.csv");
  fs.writeFileSync(table, "Amount,Owner,Created At,First Response At,Industry,URL\n" + "1,a,,,x,y\n".repeat(500001));
  NAMES.forEach((name) => {
    const result = runSkill(name, table, ...SKILLS[name].extra.filter((value) => value !== "--by" && value !== "Owner"));
    assert.equal(result.code, 2, name);
    // The calculators read no table. They refuse the file for its size.
    assert.match(result.err, NUMBERS_ONLY.includes(name) ? /is over 64 KB/ : /has more than 500,000 rows\. Split it and run each part\./, name);
    assert.equal(result.out, "", name);
  });
  const lines = path.join(dir, "long.txt");
  fs.writeFileSync(lines, "https://a.example/\n".repeat(500001));
  assert.match(runSkill("utm-audit", lines).err, /has more than 500,000 links/);
});

// One hostile file per script: escape sequences, a bell, text-direction
// overrides and C1 controls in headers, cells and names.
const HOSTILE = {
  "pipeline-hygiene": [
    `Deal Na${ESC}[31mme,Stage,Amount,Close Date,Last Activity,Next Step,Owner,Stage Changed`,
    `Bad${ESC}[2J${ESC}[31m deal,Pro${ESC}]0;owned\u0007posal,100,2020-01-01,2020-01-01,,Eve${ESC}[5m\u202e,2020-01-01`,
    `Worse\u009b31m deal,Open\u2066,x${ESC}[0m,${ESC}[31m,\u0007,,Mal\u2069\u0000lory,`.replace("\u0000", ""),
  ].join("\n"),
  "speed-to-lead-audit": [
    `Lead,Own${ESC}[31mer,Created At,First Response At`,
    `A,Eve${ESC}[2J${ESC}]0;owned\u0007,2026-12-07 09:00,2026-12-07 09:30`,
    `B,Mal\u202e\u009b31mlory,2026-12-07 10:00${ESC}[31m,`,
    `C,Eve\u2066,2026-12-08 10:00,`,
  ].join("\n"),
  "icp-scoring": [
    `Account Name,Indus${ESC}[31mtry,Employees`,
    `North${ESC}[2J${ESC}]0;owned\u0007,Retail,10`,
    `South\u202e\u009b31m,Min${ESC}[5ming,abc${ESC}[0m`,
  ].join("\n"),
  "utm-audit": [
    `https://a.example/?utm_source=x${ESC}[31m&utm_medium=email&utm_campaign=c`,
    `https://a.example/?utm_source=x%1B%5B2J&utm_medium=e%E2%80%AEmail&utm_campaign=c%07`,
    `not${ESC}]0;owned\u0007 a link\u202e\u009b31m`,
    `https://a.example/?UTM_${ESC}Source=1&utm_source=%C2%9B31m&utm_source=2`,
  ].join("\n"),
  "lead-routing-audit": [
    `Comp${ESC}[31many,Own${ESC}[31mer,Terri${ESC}]0;owned\u0007tory,Created At,Assigned At`,
    `Bad${ESC}[2J${ESC}[31m lead,Eve${ESC}[5m\u202e,We${ESC}[31mst,2026-12-01 09:00,2026-12-05 09:00`,
    `Worse\u009b31m lead,,No${ESC}rth\u2066,2026-12-01 09:00${ESC}[0m,\u0007`,
    `Queue\u2069 lead,Que${ESC}[31mue,Ea${ESC}st,2026-12-02,`,
    `Fine lead,Mal\u202e\u009b31mlory,Ea${ESC}st,2026-12-02 10:00,2026-12-02 10:05`,
  ].join("\n"),
  "forecast-check": [
    `Deal Na${ESC}[31mme,Sta${ESC}ge,Forecast Category,Amount,Close Date,Last Activity,Next Step,Owner,Probability`,
    `Bad${ESC}[2J${ESC}[31m deal,Disc${ESC}]0;owned\u0007overy,Commit,100,2020-01-01,2020-01-01,,Eve${ESC}[5m\u202e,10`,
    `Worse\u009b31m deal,Open\u2066,Best${ESC} Case,x${ESC}[0m,${ESC}[31m,\u0007,,Mal\u2069lory,x${ESC}`,
    `Odd deal,Prop${ESC}osal,Str${ESC}[31metch\u202e,5,2030-01-01,2026-12-01,Step,Eve,80`,
  ].join("\n"),
  "territory-balance": [
    `Acc${ESC}[31mount,Own${ESC}[31mer,Emplo${ESC}]0;owned\u0007yees`,
    `Bad${ESC}[2J account,Eve${ESC}[5m\u202e,100`,
    `Worse\u009b31m account,Mal\u2069lory\u2066,x${ESC}[0m`,
    `Queue account,Que${ESC}[31mue,5`,
    `Fine account,Eve${ESC}[5m\u202e,40`,
  ].join("\n"),
  "win-loss-summary": [
    `Deal Na${ESC}[31mme,Sta${ESC}ge,Amo${ESC}unt,Close${ESC}[31m Date,Crea${ESC}ted,Rea${ESC}]0;owned\u0007son,Sou${ESC}[31mrce`,
    `Bad${ESC}[2J deal,Closed Lost,100,2026-08-01,2026-07-01,Pri${ESC}[5mce\u202e,In${ESC}bound`,
    `Worse\u009b31m deal,Closed Won,x${ESC}[0m,2026-08-02,${ESC}[31m,,Out\u2066bound\u2069`,
    `Odd deal,Closed Lost,5,\u0007,2026-07-01,No${ESC} decision,In${ESC}bound`,
    `Open deal,Prop${ESC}osal,5,2026-08-03,2026-07-01,,Eve${ESC}nt`,
  ].join("\n"),
  "funnel-conversion": [
    `Deal Na${ESC}[31mme,Sta${ESC}ge,Lost${ESC}[31m At,Crea${ESC}]0;owned\u0007ted`,
    `Bad${ESC}[2J deal,Disc${ESC}]0;owned\u0007overy,,2026-07-01`,
    `Worse\u009b31m deal,Prop${ESC}osal\u202e,,2026-07-02`,
    `Odd deal,Closed Lost,Disc${ESC}]0;owned\u0007overy,2026-07-03`,
    `Lost deal,Closed Lost,No${ESC}[5mwhere\u2066,2026-07-03`,
    `Held deal,On${ESC}[31m Hold\u2069,,2026-07-04`,
    `Won deal,Closed Won,,${ESC}[31m`,
  ].join("\n"),
  "sales-cycle-length": [
    `Deal Na${ESC}[31mme,Sta${ESC}ge,Crea${ESC}ted,Close${ESC}[31m Date,Seg${ESC}]0;owned\u0007ment`,
    `Bad${ESC}[2J deal,Closed Lost,2026-07-01,2026-08-01,En${ESC}[5mterprise\u202e`,
    `Worse\u009b31m deal,Closed Won,2026-07-01,2026-07-20,S${ESC}MB\u2066`,
    `Back${ESC}]0;owned\u0007wards\u202e deal,Closed Won,2026-08-01,2026-07-01,S${ESC}MB\u2066`,
    `Odd deal,Closed Lost,${ESC}[31m,\u0007,Mid\u2069`,
    `Open deal,Prop${ESC}osal,2026-07-01,2026-08-03,Mid\u2069`,
  ].join("\n"),
  "reverse-funnel": [
    `Sta${ESC}[31mge,Ra${ESC}te,Da${ESC}]0;owned\u0007ys`,
    `Le${ESC}[2Jad\u202e,25,5`,
    `Quali\u009b31mfied\u2066,x${ESC}[0m,${ESC}[31m`,
    `Meet${ESC}]0;owned\u0007ing,50,\u0007`,
    `Won\u2069 deal,7${ESC},`,
  ].join("\n"),
  "pipeline-coverage": [
    `Deal Na${ESC}[31mme,Sta${ESC}ge,Amo${ESC}unt,Close${ESC}[31m Date,Crea${ESC}ted,Own${ESC}]0;owned\u0007er`,
    `Bad${ESC}[2J deal,Prop${ESC}osal\u202e,100,2020-01-01,2026-07-01,Eve${ESC}[5m\u202e`,
    `Worse\u009b31m deal,Disc${ESC}]0;owned\u0007overy,,2027-06-01,2027-02-10,Mal\u2069lory\u2066`,
    `Odd deal,Nego${ESC}tiation,x${ESC}[0m,${ESC}[31m,\u0007,Eve`,
    `Late deal,Prop${ESC}osal\u202e,50,,2027-03-14,`,
  ].join("\n"),
  "gtm-systems-scorecard": [
    `Ques${ESC}[31mtion,Ans${ESC}wer,No${ESC}]0;owned\u0007tes`,
    `crm-duplicates,0,Bad${ESC}[2J${ESC}[31m note\u202e`,
    `crm-ownership,ye${ESC}[31ms,Worse\u009b31m note`,
    `no${ESC}[31mt-a-question\u2066,1,x`,
    `ai-undo,n,${ESC}[0m\u0007`,
    `crm-duplicates,3,again\u2069`,
  ].join("\n"),
  "sales-capacity": JSON.stringify({ name: `Pl${ESC}[2Jan${ESC}]0;owned\u0007 A\u202e\u009b31m\u2066`, first_month: "2027-01", target: 500000, quota: 600000, attainment: 80, ramped_reps: 1, ramp: [0, 50] }),
  "sales-commission": [
    `Re${ESC}[31mp,Amo${ESC}unt,De${ESC}]0;owned\u0007al`,
    `Eve${ESC}[5m\u202e,1000,Bad${ESC}[2J${ESC}[31m deal`,
    `Mal\u2069lory\u2066,-250.5,Worse\u009b31m deal`,
    `Tr${ESC}ent,x${ESC}[0m,\u0007`,
    `No${ESC}[31mbody\u202e,40,Odd deal`,
  ].join("\n"),
  "snapshot-diff": [
    `I${ESC}[31mD,Na${ESC}me,Sta${ESC}]0;owned\u0007ge`,
    `A${ESC}[2J1\u202e,Bad${ESC}[31m account,Open\u2066`,
    `B\u009b31m2,Worse${ESC}[5m account\u2069,Wo${ESC}n`,
    `C3,Fine account,${ESC}[0m\u0007`,
    `,No${ESC} id,x`,
  ].join("\n"),
  "renewal-calendar": [
    `Acc${ESC}[31mount,Rene${ESC}wal,Amo${ESC}]0;owned\u0007unt`,
    `Bad${ESC}[2J${ESC}[31m account\u202e,2027-03-01,100`,
    `Worse\u009b31m account\u2066,2027-${ESC}[31m04-01,x${ESC}[0m`,
    `Late\u2069 account,2027-01-01,5`,
    `Odd account,\u0007,${ESC}[31m`,
  ].join("\n"),
  "cac-payback-ltv": JSON.stringify({
    name: `Nu${ESC}[2Jmbers${ESC}]0;owned\u0007\u202e\u009b31m`,
    spend: [{ name: `Paid${ESC}[31m media\u202e`, amount: 1000 }, { name: `Bra${ESC}]0;owned\u0007nd\u2066\u009b`, amount: 500, in_cac: false }],
    customers: 10,
    revenue: 50,
    margin: 80,
    churn: 2,
  }),
};

NAMES.forEach((name) => {
  test(`${name}: terminal control characters from a file are never printed`, (t) => {
    const dir = tempDir(t);
    // Windows refuses control characters in a file name, so the name is plain there.
    const input = path.join(dir, `in${process.platform === "win32" ? "" : ESC + "[31m"}.${name === "utm-audit" ? "txt" : "csv"}`);
    fs.writeFileSync(input, HOSTILE[name]);
    let extra = SKILLS[name].extra;
    if (name === "icp-scoring") {
      const rubric = path.join(dir, process.platform === "win32" ? "rubric.json" : `rubric${ESC}[31m.json`);
      const label = `Lab${ESC}[31mel\u202e`;
      fs.writeFileSync(rubric, JSON.stringify({ name: `Rub${ESC}[2Jric\u009b`, rules: [{ label, column: `Indus${ESC}[31mtry`, test: "equals", value: `Re${ESC}tail`, points: 5 }, { column: "Employees", test: "at_least", value: 1, points: 1 }], tiers: [{ name: `A${ESC}[31m\u2066`, min: 0 }] }));
      extra = ["--rubric", rubric];
    }
    if (name === "speed-to-lead-audit") extra = ["--by", "2"];
    if (name === "lead-routing-audit") {
      const rules = path.join(dir, process.platform === "win32" ? "rules.json" : `rules${ESC}[31m.json`);
      fs.writeFileSync(rules, JSON.stringify({ name: `Ru${ESC}[2Jles\u009b`, owners: [{ owner: `Eve${ESC}[5m\u202e`, territories: [`Ea${ESC}st`, `Sou${ESC}[31mth\u2066`] }, { owner: `Tr${ESC}ent`, territories: [`We${ESC}[31mst`] }] }));
      // The hostile headers match no known name, so the columns are named by position.
      extra = ["--rules", rules, "--today", "2026-12-15", "--name", "1", "--owner", "2", "--territory", "3", "--by", "3", "--assign-hours", "1", "--unassigned", `Que${ESC}[31mue`];
    }
    // The hostile headers match no known name, so the columns are named by position.
    if (name === "territory-balance") extra = ["--owner", "2", "--value", "3", "--unassigned", `Que${ESC}[31mue`];
    if (name === "win-loss-summary") extra = ["--today", "2026-12-15", "--outcome", "2", "--amount", "3", "--close-date", "4", "--created", "5", "--loss-reason", "6", "--by", "7"];
    if (name === "funnel-conversion") extra = ["--stages", `Disc${ESC}]0;owned\u0007overy,Prop${ESC}osal\u202e`, "--stage", "2", "--lost-at", "3", "--created", "4", "--from", "2026-01-01"];
    if (name === "sales-cycle-length") extra = ["--outcome", "2", "--created", "3", "--close-date", "4", "--name", "1", "--by", "5"];
    // The hostile headers match no known name, so the columns are named by position.
    if (name === "reverse-funnel") extra = ["--target", "500000", "--deal-size", "18000", "--start", "2027-01-01", "--today", "2026-12-28", "--reps", "3", "--stage", "1", "--rate", "2", "--days", "3"];
    const coverageBase = ["--target", "1000", "--win-rate", "25", "--period-end", "2027-03-31"];
    if (name === "pipeline-coverage") extra = coverageBase.concat(["--today", "2027-02-15", "--cycle-days", "40", "--name", "1", "--stage", "2", "--amount", "3", "--close-date", "4", "--created", "5", "--owner", "6", "--stage-rates", `Prop${ESC}osal\u202e=40,No${ESC}pe=5`]);
    if (name === "gtm-systems-scorecard") extra = ["--question", "1", "--answer", "2", "--notes", "3", "--company", `Ac${ESC}[2Jme\u202e\u009b`];
    if (name === "sales-commission") {
      const plan = path.join(dir, process.platform === "win32" ? "plan.json" : `plan${ESC}[31m.json`);
      fs.writeFileSync(plan, JSON.stringify({ name: `Pl${ESC}[2Jan\u009b\u202e`, base_rate: 10, reps: [{ name: `Eve${ESC}[5m\u202e`, quota: 1000 }, { name: `Mal\u2069lory\u2066`, quota: 500, draw: 20 }] }));
      extra = ["--plan", plan, "--rep", "1", "--amount", "2", "--deal", "3"];
    }
    if (name === "snapshot-diff") {
      const older = path.join(dir, process.platform === "win32" ? "older.csv" : `older${ESC}[31m.csv`);
      fs.writeFileSync(older, [`I${ESC}[31mD,Na${ESC}me,Sta${ESC}]0;owned\u0007ge`, `A${ESC}[2J1\u202e,Was${ESC}[31m\u202e,Open\u2066`, `Z${ESC}9,Gone${ESC}[5m\u2069,x`, `C3,Fine account,Old${ESC}`].join("\n"));
      extra = ["--before", older, "--id", "1", "--before-id", "1"];
    }
    if (name === "renewal-calendar") extra = ["--today", "2027-02-15", "--notice-days", "60", "--account", "1", "--renewal", "2", "--amount", "3"];
    const out = path.join(dir, "out.csv");
    const runs = [[input, ...extra], [input, ...extra, "--limit", "50", "--out", out], [input, ...extra, "--json"]];
    runs.forEach((argv, index) => {
      const result = runSkill(name, ...argv);
      assert.equal(result.code, 0, `${index}: ${result.err}`);
      assert.doesNotMatch(result.out + result.err, CONTROL, String(index));
      assert.ok(result.out.length > 100);
    });
    // The JSON is still valid and still carries the original text, escaped.
    const parsed = JSON.parse(runSkill(name, input, ...extra, "--json").out);
    assert.equal(parsed.file, input);
    // Mistakes that echo text from the command line or the file are cleaned too.
    const mistakes = [
      [input, ...extra, `--bad${ESC}[31m`],
      [input, ...extra, "--out", path.join(dir, `no${ESC}[31m`, "x.csv")],
      [path.join(dir, `missing${ESC}[31m\u202e.csv`), ...extra],
      [input, ...extra, "--limit", `1${ESC}[31m`],
    ];
    if (name === "pipeline-hygiene") mistakes.push([input, "--owner", `no${ESC}[31mpe`], [input, "--closed", `x${ESC}[31m`, "--stage", "none"]);
    if (name === "speed-to-lead-audit") mistakes.push([input, "--by", `no${ESC}[31mpe`], [input, "--created", "1", "--responded", "1", "--business-hours", `9${ESC}-17`]);
    if (name === "utm-audit") mistakes.push([input, "--column", `no${ESC}[31mpe`]);
    if (name === "sales-commission") {
      const bad = path.join(dir, "bad.json");
      fs.writeFileSync(bad, JSON.stringify({ [`ke${ESC}[31my\u202e`]: 1, reps: [] }));
      const twice = path.join(dir, "twice.json");
      fs.writeFileSync(twice, JSON.stringify({ base_rate: 5, reps: [{ name: `Eve${ESC}[31m\u202e`, quota: 1 }, { name: `eve${ESC}[31m\u202e`, quota: 1 }] }));
      mistakes.push([input, "--plan", bad], [input, "--plan", twice], [input, "--plan", input], [input, ...extra.slice(0, 2), "--rep", `no${ESC}[31mpe`], [input, ...extra.slice(0, 2), "--rep", "1", "--amount", "1"], [input]);
    }
    if (name === "snapshot-diff") mistakes.push([input, ...extra.slice(0, 2), "--id", `no${ESC}[31mpe`], [input, ...extra, "--ignore", `no${ESC}[31mpe\u202e`], [input, ...extra, "--ignore", "1"], [input, "--before", path.join(dir, `gone${ESC}[31m.csv`)], [input]);
    if (name === "renewal-calendar") mistakes.push([input, "--today", `2027${ESC}[31m`], [input, "--today", "2027-02-30", "--renewal", "2"], [input, ...extra, "--months", `9${ESC}`], [input, ...extra, "--notice-days", `9${ESC}`], [input, "--today", "2027-02-15", "--renewal", `no${ESC}[31mpe`], [input, "--today", "2027-02-15", "--renewal", "2", "--amount", "2"]);
    if (name === "lead-routing-audit") {
      const bad = path.join(dir, "bad.json");
      fs.writeFileSync(bad, JSON.stringify({ [`ke${ESC}[31my\u202e`]: 1, owners: [] }));
      const twice = path.join(dir, "twice.json");
      fs.writeFileSync(twice, JSON.stringify({ owners: [{ owner: `Eve${ESC}[31m\u202e`, territories: ["a"] }, { owner: `eve${ESC}[31m\u202e`, territories: ["b"] }] }));
      const table = path.join(dir, "bad-rules.csv");
      fs.writeFileSync(table, `Own${ESC}[31mer,Zone\nEve,West\n`);
      mistakes.push([input, "--rules", bad], [input, "--rules", twice], [input, "--rules", table], [input, "--owner", `no${ESC}[31mpe`], [input, "--by", `no${ESC}[31mpe`], [input, "--today", `2026${ESC}[31m`], [input, "--assign-hours", `1${ESC}`]);
    }
    if (name === "forecast-check") {
      extra = extra.concat(["--name", "1", "--stage", "2"]);
      mistakes.push(
        [input, "--category", `no${ESC}[31mpe`],
        [input, "--stages", `A${ESC}[31m,B\u202e`, "--commit-from", `C${ESC}[31m`],
        [input, "--commit", `Up${ESC}side\u202e`, "--best-case", `up${ESC}side`],
        [input, "--period-end", `2026${ESC}[31m`],
        [input, "--closed", `x${ESC}[31m`, "--stage", "none"],
        [input, "--commit-probability", `5${ESC}`],
      );
    }
    if (name === "territory-balance") mistakes.push([input, "--owner", `no${ESC}[31mpe`], [input, "--owner", "2", "--value", `no${ESC}[31mpe`], [input, "--owner", "2", "--value", "2"], [input, "--owner", "2", "--unassigned", ","]);
    if (name === "win-loss-summary") {
      mistakes.push(
        [input, "--outcome", `no${ESC}[31mpe`],
        [input, "--outcome", "2", "--by", `no${ESC}[31mpe`],
        [input, "--outcome", "2", "--today", `2026${ESC}[31m`],
        [input, "--outcome", "2", "--close-date", "4", "--from", `2026${ESC}[31m`],
        [input, "--outcome", "2", "--close-date", "4", "--days", `9${ESC}`],
        [input, "--outcome", "2", "--min-sample", `9${ESC}`],
        [input, "--outcome", "2", "--won", `a${ESC}`, "--lost", `A${ESC}`],
      );
    }
    if (name === "funnel-conversion") {
      mistakes.push(
        [input, "--stages", "a,b", "--stage", `no${ESC}[31mpe`],
        // With no --stages the message lists the stage values in the file.
        [input, "--stage", "2"],
        [input, "--stage", "2", "--stages", `A${ESC}[31m\u202e,a${ESC}[31m\u202e`],
        [input, "--stage", "2", "--stages", `Open${ESC},Closed Won${ESC}`],
        [input, "--stage", "2", "--stages", "a,b", "--created", "4", "--from", `2026${ESC}[31m`],
        [input, "--stage", "2", "--stages", "a,b", "--min-sample", `9${ESC}`],
        [input, "--stage", "2", "--stages", "a,b", "--won", `x${ESC}`, "--lost", `X${ESC}`],
      );
    }
    if (name === "sales-cycle-length") {
      mistakes.push(
        [input, "--outcome", `no${ESC}[31mpe`],
        [input, "--outcome", "2", "--created", "3", "--close-date", "4", "--by", `no${ESC}[31mpe`],
        [input, "--outcome", "2", "--created", "3", "--close-date", "4", "--to", `2026${ESC}[31m`],
        [input, "--outcome", "2", "--created", "3", "--close-date", "4", "--min-sample", `9${ESC}`],
        [input, "--outcome", "2", "--created", "3", "--close-date", "4", "--won", `a${ESC}`, "--lost", `A${ESC}`],
        // With no column named, the message lists the headers of the file.
        [input],
      );
    }
    if (name === "reverse-funnel") {
      mistakes.push(
        [input, "--target", `5${ESC}[31m`, "--deal-size", "1", "--stage", "1", "--rate", "2"],
        [input, "--target", "5", "--deal-size", "1", "--stage", `no${ESC}[31mpe`],
        [input, ...extra, "--period", `we${ESC}ek`],
        [input, "--target", "5", "--deal-size", "1", "--stage", "1", "--rate", "2", "--start", `2027${ESC}[31m`],
        [input, "--target", "5", "--deal-size", "1", "--stage", "1", "--rate", "2", "--reps", `4${ESC}`],
        // With no column named, the message lists the headers of the file.
        [input, "--target", "5", "--deal-size", "1"],
      );
    }
    if (name === "pipeline-coverage") {
      mistakes.push(
        [input, "--amount", "3", "--target", `1${ESC}`, "--win-rate", "25", "--period-end", "2027-03-31"],
        [input, ...coverageBase, "--amount", `no${ESC}[31mpe`],
        [input, "--amount", "3", "--target", "1", "--win-rate", `2${ESC}5`, "--period-end", "2027-03-31"],
        [input, "--amount", "3", "--target", "1", "--win-rate", "25", "--period-end", `2027${ESC}[31m`],
        [input, ...coverageBase, "--amount", "3", "--today", `2027${ESC}[31m`],
        [input, ...coverageBase, "--amount", "3", "--stage-rates", `A${ESC}[31m\u202e`],
        [input, ...coverageBase, "--amount", "3", "--stage-rates", `A${ESC}=1,a${ESC}=2`],
        [input, ...coverageBase, "--amount", "3", "--stage-rates", `A${ESC}=x${ESC}`],
        // With no column named, the message lists the headers of the file.
        [input, ...coverageBase],
      );
    }
    if (name === "gtm-systems-scorecard") {
      mistakes.push(
        [input, "--question", `no${ESC}[31mpe`],
        // With no column named, the message lists the headers of the file.
        [input],
        // No row names a question, so the message shows what the column holds.
        [input, "--question", "3", "--answer", "2"],
        [input, ...extra, "--questions", "--out", path.join(dir, "questions.csv")],
      );
      // The questions can still be printed for a hostile file, and stay clean.
      [[], ["--json"]].forEach((more) => {
        const shown = runSkill(name, input, ...extra, "--questions", ...more);
        assert.equal(shown.code, 0);
        assert.doesNotMatch(shown.out + shown.err, CONTROL);
      });
    }
    if (NUMBERS_ONLY.includes(name)) {
      // A key, a value and broken JSON from the file are all named without their control characters.
      const write = (file, text) => {
        fs.writeFileSync(path.join(dir, file), text);
        return [path.join(dir, file)];
      };
      const good = JSON.parse(HOSTILE[name]);
      mistakes.push(
        write("key.json", JSON.stringify(Object.assign({ [`ke${ESC}[31my\u202e`]: 1 }, good))),
        write("currency.json", JSON.stringify(Object.assign({}, good, { currency: `US${ESC}[31mD` }))),
        write("broken.json", `{"name": "x${ESC}[31m",`),
        write("list.json", `["${ESC}[31m"]`),
      );
    }
    if (name === "icp-scoring") {
      const bad = path.join(dir, "bad.json");
      fs.writeFileSync(bad, JSON.stringify({ [`ke${ESC}[31my\u202e`]: 1, rules: [], tiers: [] }));
      mistakes.push([input, "--rubric", bad], [input, "--rubric", extra[1], "--name", `no${ESC}[31mpe`]);
      const missing = path.join(dir, "missing.json");
      fs.writeFileSync(missing, JSON.stringify({ rules: [{ column: `Gone${ESC}[31m\u202e`, test: "is_filled", points: 1 }], tiers: [{ name: "A", min: 0 }] }));
      mistakes.push([input, "--rubric", missing]);
    }
    mistakes.forEach((argv, index) => {
      const result = runSkill(name, ...argv);
      assert.equal(result.code, 2, `mistake ${index}`);
      assert.ok(result.err.length > 0);
      assert.doesNotMatch(result.out + result.err, CONTROL, `mistake ${index}`);
    });
  });
});

test("show replaces every control and text-direction character", () => {
  const { show } = require("../skills/utm-audit/scripts/common.js");
  let text = "";
  for (let code = 0; code < 0x20; code++) text += String.fromCharCode(code);
  for (let code = 0x7f; code <= 0x9f; code++) text += String.fromCharCode(code);
  text += "\u2028\u2029\u202a\u202b\u202c\u202d\u202e\u2066\u2067\u2068\u2069";
  assert.equal(show("a" + text + "b"), "a" + " ".repeat(text.length) + "b");
  assert.equal(show(`a${ESC}[31mb\u202ec`), "a [31mb c");
});

const SCORECARD_IDS = ["crm-duplicates", "crm-required-fields", "crm-ownership", "crm-definitions", "crm-stale-records", "routing-assignment", "routing-response-time", "routing-target", "routing-after-hours"];
const FORMULAS = ['=HYPERLINK("http://evil.example","x")', "+cmd|' /C calc'!A0", "@SUM(1+1)", "-1+1", "\t=1+1", "=1+1"];

test("formula cells are made safe in every saved file, and plain numbers and phone numbers are left alone", (t) => {
  const dir = tempDir(t);
  const quote = (value) => '"' + value.replace(/"/g, '""') + '"';
  const keep = ["-40", "+12", "+1 555 010 0199"];
  const inputs = {
    "pipeline-hygiene": "Deal Name,Stage,Amount,Close Date,Last Activity,Next Step,Owner,Notes\n" + FORMULAS.concat(keep).map((value) => `${quote(value)},Proposal,,2020-01-01,2020-01-01,${quote(value)},${quote(value)},${quote(value)}`).join("\n") + "\n",
    "speed-to-lead-audit": "Lead,Owner,Created At,First Response At\n" + FORMULAS.concat(keep).map((value) => `${quote(value)},${quote(value)},2026-12-07 09:00,${quote(value)}`).join("\n") + "\n",
    "icp-scoring": "Account Name,Industry,Employees\n" + FORMULAS.concat(keep).map((value) => `${quote(value)},${quote(value)},${quote(value)}`).join("\n") + "\n",
    "utm-audit": "Asset,URL\n" + FORMULAS.concat(keep).map((value) => `x,${quote(value)}`).join("\n") + `\nx,${quote("https://a.example/?utm_source==1+1&utm_medium=@x&utm_campaign=-y")}\n`,
    // Every row took four days to assign, so every row is flagged and saved.
    "lead-routing-audit": "Company,Owner,Territory,Created At,Assigned At,Notes\n" + FORMULAS.concat(keep).map((value) => `${quote(value)},${quote(value)},${quote(value)},2026-12-01 09:00,2026-12-05 09:00,${quote(value)}`).join("\n") + "\n",
    "forecast-check": "Deal Name,Stage,Forecast Category,Amount,Close Date,Last Activity,Next Step,Owner,Notes\n" + FORMULAS.concat(keep).map((value) => `${quote(value)},${quote(value)},Commit,,2020-01-01,2020-01-01,${quote(value)},${quote(value)},${quote(value)}`).join("\n") + "\n",
    // The saved file has one row per owner, so the owner cell is where a formula could land.
    "territory-balance": "Account Name,Owner,Employees\n" + FORMULAS.concat(keep).map((value) => `${quote(value)},${quote(value)},10`).join("\n") + "\n",
    "win-loss-summary": "Deal Name,Stage,Amount,Close Date,Created Date,Loss Reason,Notes\n" + FORMULAS.concat(keep).map((value) => `${quote(value)},Closed Lost,,2026-08-01,2026-07-01,${quote(value)},${quote(value)}`).join("\n") + "\n",
    // A lost record is saved whatever its stage before lost says, so a formula there reaches the file.
    "funnel-conversion": "Deal Name,Stage,Stage Before Lost,Notes\n" + FORMULAS.concat(keep).map((value) => `${quote(value)},Closed Lost,${quote(value)},${quote(value)}`).join("\n") + "\n",
    "sales-cycle-length": "Deal Name,Stage,Created Date,Close Date,Segment\n" + FORMULAS.concat(keep).map((value) => `${quote(value)},Closed Lost,2026-07-01,2026-08-01,${quote(value)}`).join("\n") + "\n",
    // A funnel has eight stages at most, so the formulas are the stage names and the plain values ride in a notes column.
    "reverse-funnel": "Stage,Conversion Rate,Days To Next,Notes\n" + FORMULAS.concat(keep.slice(0, 2)).map((value, index) => `${quote(value)},50,1,${quote(keep[index % keep.length])}`).join("\n") + "\n",
    "pipeline-coverage": "Deal,Stage,Amount,Close Date,Owner,Notes\n" + FORMULAS.concat(keep).map((value) => `${quote(value)},${quote(value)},10,2027-03-01,${quote(value)},${quote(value)}`).join("\n") + "\n",
    // Every answer is 0, so every row is a gap and is saved with its note.
    "gtm-systems-scorecard": "Question ID,Answer,Notes\n" + FORMULAS.concat(keep).map((value, index) => `${SCORECARD_IDS[index]},0,${quote(value)}`).join("\n") + "\n",
    "sales-commission": "Rep,Amount,Deal,Notes\n" + FORMULAS.concat(keep).map((value) => `${quote(value)},100,${quote(value)},${quote(value)}`).join("\n") + "\n",
    "snapshot-diff": "ID,Name,Notes\n" + FORMULAS.concat(keep).map((value, index) => `R${index},${quote(value)},${quote(value)}`).join("\n") + `\n${quote("=NEW()")},x,y\n`,
    "renewal-calendar": "Account,Renewal Date,Amount,Notes\n" + FORMULAS.concat(keep).map((value) => `${quote(value)},2027-03-01,10,${quote(value)}`).join("\n") + "\n",
  };
  NAMES.filter((name) => !NUMBERS_ONLY.includes(name)).forEach((name) => {
    const input = path.join(dir, name + ".csv");
    fs.writeFileSync(input, inputs[name]);
    const out = path.join(dir, name + "-out.csv");
    let extra = SKILLS[name].extra;
    if (name === "snapshot-diff") {
      // The older export holds plain text where the newer one holds formulas, and one record with a formula as its ID.
      const older = path.join(dir, "older.csv");
      fs.writeFileSync(older, "ID,Name,Notes\n" + FORMULAS.concat(keep).map((value, index) => `R${index},was,was`).join("\n") + `\n${quote("@OLD()")},x,y\n`);
      extra = ["--before", older];
    }
    if (name === "icp-scoring") {
      const rubric = path.join(dir, "rubric.json");
      fs.writeFileSync(rubric, JSON.stringify({ rules: [{ label: "=cmd", column: "Industry", test: "is_filled", points: 5 }, { label: "-penalty", column: "Industry", test: "is_filled", points: -9 }], tiers: [{ name: "=A", min: 0 }, { name: "@none", min: -100 }] }));
      extra = ["--rubric", rubric];
    }
    if (name === "lead-routing-audit") {
      // The rules name owners and territories that are formulas themselves, so they reach the Problems cell.
      const rules = path.join(dir, "rules.json");
      fs.writeFileSync(rules, JSON.stringify({ owners: Array.from(new Set(FORMULAS.map((value) => value.trim())), (value) => ({ owner: value, territories: ["=elsewhere", "@there"] })) }));
      extra = ["--rules", rules, "--today", "2026-12-15", "--assign-hours", "1"];
    }
    const result = runSkill(name, input, ...extra, "--out", out);
    assert.equal(result.code, 0, `${name}: ${result.err}`);
    const text = fs.readFileSync(out, "utf8");
    const saved = csv.parse(text);
    assert.ok(saved.rows.length >= FORMULAS.length, name);
    let kept = 0;
    saved.rows.forEach((row) =>
      row.forEach((cell) => {
        if (/^[=+\-@\t\r]/.test(cell)) {
          assert.match(cell, /^[+-]\d[\d,]*(\.\d+)?$|^\+\d[\d\s().-]*$/, `${name} saved a cell that a spreadsheet could run: ${JSON.stringify(cell)}`);
          kept++;
        }
      }),
    );
    assert.ok(kept >= 3, `${name} kept ${kept} plain signed values as typed`);
    // The link checker trims each link, and the balance report trims each owner name,
    // so a leading tab is gone before the cell is saved.
    FORMULAS.forEach((formula) => {
      // A cell that opens with a tab is marked as a whole, and the part after the tab is marked too,
      // so a program that splits on tabs does not find a formula there.
      const typed = name === "utm-audit" || name === "territory-balance" ? formula.trim() : formula;
      const wanted = typed.startsWith("\t") ? "'\t'" + typed.slice(1) : "'" + typed;
      assert.ok(saved.rows.some((row) => row.includes(wanted)), `${name} lost ${JSON.stringify(formula)}`);
    });
    // The raw file has no line that starts a cell with a formula character either.
    assert.doesNotMatch(text, /(^|,)"?[=@]/m, name);
  });
});

test("the two calculators save numbers only, so a formula typed as a name never reaches the saved file", (t) => {
  const dir = tempDir(t);
  const inputs = {
    "sales-capacity": { name: FORMULAS[0], first_month: "2027-01", target: 900000, quota: 600000, attainment: 80, ramped_reps: 1 },
    "cac-payback-ltv": { name: FORMULAS[0], spend: FORMULAS.map((value) => ({ name: value, amount: 100 })), customers: 3, revenue: 50, margin: -20, churn: 2 },
  };
  NUMBERS_ONLY.forEach((name) => {
    const input = path.join(dir, name + ".json");
    fs.writeFileSync(input, JSON.stringify(inputs[name]));
    const out = path.join(dir, name + "-out.csv");
    const result = runSkill(name, input, "--out", out);
    assert.equal(result.code, 0, `${name}: ${result.err}`);
    const text = fs.readFileSync(out, "utf8");
    const saved = csv.parse(text);
    assert.ok(saved.rows.length >= 12, name);
    saved.rows.forEach((row) => row.forEach((cell) => assert.match(cell, /^(-?\d+(\.\d+)?|\d{4}-\d{2}|Yes|No|)$/, `${name} saved ${JSON.stringify(cell)}`)));
    assert.doesNotMatch(text, /(^|,)"?[=@]/m, name);
    assert.doesNotMatch(text, /HYPERLINK|cmd|SUM/, name);
  });
});

test("the two calculators refuse a file over 64 KB and any key they do not know, such as __proto__", (t) => {
  const dir = tempDir(t);
  const base = {
    "sales-capacity": { first_month: "2027-01", quota: 600000, attainment: 80, ramped_reps: 1 },
    "cac-payback-ltv": { spend: [{ name: "__proto__", amount: 100 }, { name: "constructor", amount: 5 }], customers: 3, revenue: 50, margin: 80, churn: 2 },
  };
  NUMBERS_ONLY.forEach((name) => {
    const write = (file, text) => {
      fs.writeFileSync(path.join(dir, `${name}-${file}`), text);
      return path.join(dir, `${name}-${file}`);
    };
    const out = path.join(dir, `${name}-out.csv`);
    const big = runSkill(name, write("big.json", JSON.stringify(Object.assign({ name: "x".repeat(1024 * 1024) }, base[name]))), "--out", out);
    assert.equal(big.code, 2, name);
    assert.match(big.err, /is over 64 KB/, name);
    const text = JSON.stringify(base[name]);
    ["__proto__", "constructor", "toString", "out", "file", "path", "force", "include"].forEach((key) => {
      const top = runSkill(name, write("top.json", `{"${key}": {"polluted": 1}, ${text.slice(1)}`), "--out", out);
      assert.equal(top.code, 2, `${name} ${key}`);
      assert.ok(top.err.includes(`key that is not allowed: "${key}"`), top.err);
      assert.equal(top.out, "");
    });
    assert.equal(fs.existsSync(out), false, "a refused file saves nothing");
    // The good file runs, and names that match built-in properties are only names.
    const good = runSkill(name, write("good.json", text), "--json");
    assert.equal(good.code, 0, good.err);
    assert.equal(typeof JSON.parse(good.out), "object");
  });
  const nested = path.join(dir, "nested.json");
  fs.writeFileSync(nested, '{"first_month": "2027-01", "quota": 1, "attainment": 1, "ramping": [{"start": "2026-11", "reps": 1, "__proto__": {"polluted": 1}}]}');
  assert.match(runSkill("sales-capacity", nested).err, /Ramping row 1 has a key that is not allowed: "__proto__"/);
  fs.writeFileSync(nested, '{"spend": [{"amount": 1, "__proto__": {"polluted": 1}}], "customers": 1, "revenue": 1, "margin": 1, "churn": 1}');
  assert.match(runSkill("cac-payback-ltv", nested).err, /Spend line 1 has a key that is not allowed: "__proto__"/);
  assert.deepEqual(JSON.parse(runSkill("cac-payback-ltv", path.join(dir, "cac-payback-ltv-good.json"), "--json").out).spend.lines.map((line) => line.name), ["__proto__", "constructor"]);
  assert.equal({}.polluted, undefined);
  assert.deepEqual(Object.keys(Object.prototype), []);
});

test("hostile inputs do not break a script: a 1 MB cell and headers named after built-in properties", (t) => {
  const dir = tempDir(t);
  const big = "x".repeat(1024 * 1024);
  const inputs = {
    "pipeline-hygiene": `__proto__,constructor,Stage,Amount,Close Date,Last Activity,Next Step,Owner,toString\n${big},1,Proposal,10,2020-01-01,2020-01-01,,__proto__,2\nsmall,1,Proposal,10,2020-01-01,2020-01-01,,constructor,2\nx,1,Proposal,10,2020-01-01,2020-01-01,${big},hasOwnProperty,2\n`,
    "speed-to-lead-audit": `__proto__,constructor,Created At,First Response At,toString\n${big},__proto__,2026-12-07 09:00,2026-12-07 09:10,1\na,constructor,2026-12-07 09:00,,2\nb,hasOwnProperty,2026-12-07 09:00,${big},3\n`,
    "icp-scoring": `__proto__,constructor,toString,Account Name\n${big},Retail,5,${big}\nvalueOf,__proto__,abc,constructor\n`,
    "utm-audit": `__proto__,constructor,URL\n${big},1,https://a.example/?utm_source=__proto__&utm_medium=constructor&utm_campaign=${big}\nx,2,https://a.example/?utm_source=constructor&utm_medium=__proto__&utm_campaign=toString\nx,3,https://a.example/?__proto__=1&constructor=2\n`,
    "lead-routing-audit": `__proto__,constructor,Owner,Territory,Created At,Assigned At,toString\n${big},__proto__,__proto__,${big},2026-12-01 09:00,2026-12-03 09:00,1\nsmall,constructor,constructor,__proto__,2026-12-01 09:00,2026-12-03 09:00,2\nx,hasOwnProperty,,valueOf,2026-12-01 09:00,,${big}\n`,
    "forecast-check": `__proto__,constructor,Stage,Forecast Category,Amount,Close Date,Last Activity,Next Step,Owner,toString\n${big},1,__proto__,Commit,10,2020-01-01,2020-01-01,,__proto__,10\nsmall,1,constructor,commit,10,2020-01-01,2020-01-01,,constructor,90\nx,1,toString,Best Case,10,2020-01-01,2020-01-01,${big},hasOwnProperty,90\ny,1,valueOf,__proto__,10,2020-01-01,2020-01-01,,valueOf,5\n`,
    "territory-balance": `__proto__,constructor,Owner,toString\n${big},1,${big},5\nsmall,1,__proto__,7\nx,2,constructor,3\ny,2,hasOwnProperty,1\n`,
    "win-loss-summary": `__proto__,constructor,Stage,Amount,Close Date,Created Date,Loss Reason,toString\n${big},1,Closed Lost,10,2026-08-01,2026-07-01,__proto__,__proto__\nsmall,1,Closed Won,10,2026-08-01,2026-07-01,,constructor\nx,1,closed lost,10,2026-08-01,2026-07-01,${big},hasOwnProperty\n`,
    "funnel-conversion": `__proto__,constructor,Stage,Stage Before Lost,toString\n${big},1,__proto__,,2\nsmall,1,constructor,,2\nx,1,Closed Lost,${big},hasOwnProperty\ny,1,Closed Lost,__proto__,valueOf\nz,1,toString,,1\nw,1,Closed Won,,1\n`,
    "sales-cycle-length": `__proto__,constructor,Stage,Created Date,Close Date,toString\n${big},1,Closed Lost,2026-07-01,2026-08-01,__proto__\nsmall,1,Closed Won,2026-07-01,2026-08-01,constructor\nx,1,closed lost,2026-08-01,2026-07-01,hasOwnProperty\ny,1,Closed Won,2026-07-01,2026-07-11,${big}\n`,
    "reverse-funnel": `__proto__,constructor,toString\n${big},25,5\nconstructor,50,${big}\n__proto__,40,2\nhasOwnProperty,,\n`,
    "pipeline-coverage": `__proto__,constructor,Amount,Stage,Owner,Close Date,toString\n${big},1,10,__proto__,__proto__,2027-03-01,2\nsmall,1,20,constructor,constructor,2027-03-01,2\nx,1,30,${big},hasOwnProperty,2027-05-01,3\ny,1,5,toString,${big},,1\n`,
    "gtm-systems-scorecard": `__proto__,constructor,toString\ncrm-duplicates,0,${big}\n__proto__,1,x\nconstructor,2,y\ncrm-ownership,${big},z\nai-undo,n,toString\n`,
    "sales-commission": `__proto__,constructor,Amount,toString\n${big},1,10,2\n__proto__,1,20,x\nconstructor,2,5,${big}\nhasOwnProperty,3,${big},y\n`,
    "snapshot-diff": `__proto__,constructor,toString\n__proto__,${big},1\nconstructor,x,2\nhasOwnProperty,y,${big}\n${big},z,3\n`,
    "renewal-calendar": `__proto__,constructor,toString\n${big},2027-03-01,10\n__proto__,2027-04-01,${big}\nconstructor,${big},5\nhasOwnProperty,2027-03-09,7\n`,
  };
  const plan = path.join(dir, "plan.json");
  fs.writeFileSync(plan, JSON.stringify({ base_rate: 10, reps: [{ name: "__proto__", quota: 100 }, { name: "constructor", quota: 100 }, { name: "toString", quota: 100 }] }));
  const older = path.join(dir, "older.csv");
  fs.writeFileSync(older, "__proto__,constructor,toString\n__proto__,old,1\nconstructor,x,3\nvalueOf,z,1\n");
  const rules = path.join(dir, "rules.json");
  fs.writeFileSync(rules, JSON.stringify({ owners: [{ owner: "__proto__", territories: ["constructor", "toString"] }, { owner: "constructor", territories: ["__proto__"] }, { owner: "hasOwnProperty", territories: ["valueOf"] }] }));
  const rubric = path.join(dir, "rubric.json");
  fs.writeFileSync(rubric, JSON.stringify({ rules: [{ column: "__proto__", test: "is_filled", points: 1 }, { column: "constructor", test: "equals", value: "__proto__", points: 2 }, { column: "toString", test: "at_least", value: 1, points: 4 }], tiers: [{ name: "constructor", min: 0 }] }));
  const options = {
    "pipeline-hygiene": [["--today", "2026-12-15"], ["--today", "2026-12-15", "--name", "__proto__", "--stage-date", "toString"]],
    "speed-to-lead-audit": [["--by", "constructor", "--by", "__proto__", "--by", "toString"]],
    "icp-scoring": [["--rubric", rubric], ["--rubric", rubric, "--name", "__proto__"]],
    "utm-audit": [[], ["--mediums", "__proto__,constructor"]],
    "lead-routing-audit": [
      ["--today", "2026-12-15", "--rules", rules, "--assign-hours", "1"],
      ["--today", "2026-12-15", "--rules", rules, "--assign-hours", "1", "--owner", "constructor", "--name", "__proto__", "--by", "toString", "--by", "__proto__", "--unassigned", "__proto__,toString"],
    ],
    "forecast-check": [
      ["--today", "2026-12-15"],
      ["--today", "2026-12-15", "--name", "__proto__", "--probability", "toString", "--owner", "constructor", "--stages", "__proto__,constructor,toString,valueOf", "--commit", "__proto__,commit"],
    ],
    "territory-balance": [["--value", "toString"], ["--owner", "__proto__", "--value", "constructor", "--value", "toString", "--unassigned", "__proto__,toString"]],
    "win-loss-summary": [
      ["--today", "2026-12-15", "--by", "toString"],
      ["--today", "2026-12-15", "--by", "__proto__", "--won", "__proto__,closed won", "--lost", "constructor,closed lost"],
    ],
    "funnel-conversion": [
      ["--stages", "__proto__,constructor"],
      ["--stages", "constructor,__proto__,valueOf", "--stage", "Stage", "--lost-at", "toString", "--won", "hasOwnProperty,closed won", "--lost", "closed lost,toString"],
    ],
    "sales-cycle-length": [
      ["--by", "toString"],
      ["--by", "__proto__", "--name", "__proto__", "--won", "__proto__,closed won", "--lost", "constructor,closed lost"],
    ],
    "reverse-funnel": [
      ["--target", "1000", "--deal-size", "10", "--stage", "__proto__", "--rate", "constructor", "--days", "toString"],
      ["--target", "1000", "--deal-size", "10", "--stage", "__proto__", "--rate", "constructor", "--days", "toString", "--start", "2027-01-01", "--today", "2026-12-28", "--reps", "2"],
    ],
    "pipeline-coverage": [
      ["--target", "1000", "--win-rate", "25", "--period-end", "2027-03-31", "--today", "2027-02-15"],
      ["--target", "1000", "--win-rate", "25", "--period-end", "2027-03-31", "--today", "2027-02-15", "--name", "__proto__", "--owner", "Owner", "--stage-rates", "__proto__=50,constructor=10,valueOf=5"],
    ],
    "gtm-systems-scorecard": [
      ["--question", "1", "--answer", "2", "--notes", "3"],
      ["--question", "__proto__", "--answer", "constructor", "--notes", "toString", "--company", "__proto__"],
    ],
    "sales-commission": [
      ["--plan", plan, "--rep", "__proto__"],
      ["--plan", plan, "--rep", "__proto__", "--amount", "Amount", "--deal", "toString", "--split", "constructor"],
    ],
    "snapshot-diff": [
      ["--before", older, "--id", "__proto__"],
      ["--before", older, "--id", "__proto__", "--before-id", "__proto__", "--ignore", "toString"],
    ],
    "renewal-calendar": [
      ["--today", "2027-02-15", "--account", "__proto__", "--renewal", "constructor", "--amount", "toString"],
      ["--today", "2027-02-15", "--account", "__proto__", "--renewal", "constructor", "--amount", "toString", "--notice-days", "30", "--months", "3"],
    ],
  };
  NAMES.filter((name) => !NUMBERS_ONLY.includes(name)).forEach((name) => {
    const input = path.join(dir, name + ".csv");
    fs.writeFileSync(input, inputs[name]);
    options[name].forEach((extra, index) => {
      const out = path.join(dir, `${name}-${index}.csv`);
      const text = runSkill(name, input, ...extra, "--out", out);
      assert.equal(text.code, 0, `${name}: ${text.err}`);
      // The long cell is cut short on screen and kept whole in the saved file.
      assert.ok(text.out.length < 20000, `${name} printed ${text.out.length} characters`);
      assert.ok(fs.statSync(out).size > (name === "utm-audit" && index === 1 ? 100 : 1024 * 1024), name);
      const parsed = JSON.parse(runSkill(name, input, ...extra, "--json").out);
      assert.equal(typeof parsed, "object");
    });
  });
  const paid = JSON.parse(runSkill("sales-commission", path.join(dir, "sales-commission.csv"), ...options["sales-commission"][0], "--json").out);
  assert.deepEqual(paid.reps.map((rep) => [rep.rep, rep.bookings, rep.payout]), [["__proto__", 20, 2], ["constructor", 5, 0.5], ["toString", 0, 0]]);
  assert.deepEqual(paid.notInThePlan.names, ["x".repeat(40)]);
  assert.equal(paid.dealRows.leftOut, 1);
  const differences = JSON.parse(runSkill("snapshot-diff", path.join(dir, "snapshot-diff.csv"), ...options["snapshot-diff"][0], "--json").out);
  assert.deepEqual(differences.changed.list.map((entry) => entry.id), ["__proto__", "constructor"]);
  assert.deepEqual(differences.removed.list.map((entry) => entry.id), ["valueOf"]);
  assert.equal(differences.added.records, 2);
  const renewing = JSON.parse(runSkill("renewal-calendar", path.join(dir, "renewal-calendar.csv"), ...options["renewal-calendar"][0], "--json").out);
  assert.deepEqual([renewing.inTheWindow.rows, renewing.inTheWindow.amount, renewing.couldNotReadTheRenewalDate.rows], [3, 17, 1]);
  assert.equal({}.polluted, undefined);
  assert.equal(Object.prototype.owner, undefined);
  assert.deepEqual(Object.keys(Object.prototype), []);
  const owners = JSON.parse(runSkill("pipeline-hygiene", path.join(dir, "pipeline-hygiene.csv"), "--today", "2026-12-15", "--json").out).byOwner.map((entry) => entry.owner);
  assert.deepEqual(owners.sort(), ["__proto__", "constructor", "hasOwnProperty"]);
  const routed = JSON.parse(runSkill("lead-routing-audit", path.join(dir, "lead-routing-audit.csv"), ...options["lead-routing-audit"][0], "--json").out);
  assert.deepEqual(routed.spread.rows.map((entry) => entry.owner).sort(), ["__proto__", "constructor"]);
  assert.equal(routed.noOwner, 1);
  assert.equal(routed.territory.mismatched, 1);
  const forecast = JSON.parse(runSkill("forecast-check", path.join(dir, "forecast-check.csv"), "--today", "2026-12-15", "--json").out);
  assert.deepEqual(forecast.byOwner.map((entry) => entry.owner).sort(), ["__proto__", "constructor", "hasOwnProperty"]);
  assert.deepEqual(forecast.otherValues, [{ value: "__proto__", deals: 1 }]);
  const balance = JSON.parse(runSkill("territory-balance", path.join(dir, "territory-balance.csv"), "--value", "toString", "--json").out);
  assert.deepEqual(balance.measures[0].rows.map((entry) => entry.owner).filter((owner) => owner.length < 100).sort(), ["__proto__", "constructor", "hasOwnProperty"]);
  assert.equal(balance.measures[1].total, 16);
  const winLoss = JSON.parse(runSkill("win-loss-summary", path.join(dir, "win-loss-summary.csv"), "--today", "2026-12-15", "--by", "toString", "--json").out);
  assert.deepEqual(winLoss.by.groups.map((entry) => entry.value).sort(), ["__proto__", "constructor", "hasOwnProperty"]);
  assert.deepEqual(winLoss.lossReasons.map((entry) => entry.reason.length < 100 ? entry.reason : "long").sort(), ["__proto__", "long"]);
  const funnel = JSON.parse(runSkill("funnel-conversion", path.join(dir, "funnel-conversion.csv"), "--stages", "__proto__,constructor", "--json").out);
  assert.deepEqual(funnel.stages.map((entry) => [entry.stage, entry.reached]), [["__proto__", 5], ["constructor", 2], ["Won", 1]]);
  assert.deepEqual(funnel.notPlacedValues, [{ value: "toString", records: 1 }]);
  assert.deepEqual(funnel.lostRecords, { hasLostAtColumn: true, placedByColumn: 1, noStage: 0, stageNotKnown: 1 });
  const cycle = JSON.parse(runSkill("sales-cycle-length", path.join(dir, "sales-cycle-length.csv"), "--by", "toString", "--json").out);
  assert.deepEqual(cycle.by.groups.map((entry) => (entry.value.length < 100 ? entry.value : "long")).sort(), ["__proto__", "constructor", "long"]);
  assert.deepEqual(cycle.closedBeforeCreated.list.map((entry) => entry.row), [4]);
  const reverse = JSON.parse(runSkill("reverse-funnel", path.join(dir, "reverse-funnel.csv"), ...options["reverse-funnel"][0], "--json").out);
  assert.deepEqual(reverse.stages.map((entry) => (entry.name.length < 100 ? entry.name : "long")), ["long", "constructor", "__proto__", "hasOwnProperty"]);
  assert.deepEqual(reverse.stages.map((entry) => entry.count), [2000, 500, 250, 100]);
  assert.equal(reverse.warnings.length, 1);
  const coverage = JSON.parse(runSkill("pipeline-coverage", path.join(dir, "pipeline-coverage.csv"), ...options["pipeline-coverage"][1], "--json").out);
  assert.deepEqual(coverage.byStage.map((entry) => [entry.stage.length < 100 ? entry.stage : "long", entry.winRate, entry.weighted]), [["__proto__", 50, 5], ["constructor", 10, 2], ["long", 25, 0], ["toString", 25, 1.25]]);
  assert.deepEqual(coverage.stageRatesNotInFile, ["valueOf"]);
  assert.deepEqual(coverage.byOwner.map((entry) => (entry.owner.length < 100 ? entry.owner : "long")), ["hasOwnProperty", "constructor", "__proto__", "long"]);
  assert.equal(coverage.cannotCloseInTime.total.deals, 1);
  const card = JSON.parse(runSkill("gtm-systems-scorecard", path.join(dir, "gtm-systems-scorecard.csv"), ...options["gtm-systems-scorecard"][0], "--json").out);
  assert.deepEqual(card.gaps.map((entry) => entry.id), ["crm-duplicates", "ai-undo"]);
  assert.deepEqual(card.rowsThatNameNoQuestion.list.map((entry) => entry.value), ["__proto__", "constructor"]);
  assert.deepEqual(card.answersNotRead.map((entry) => entry.question), ["crm-ownership"]);
  assert.deepEqual([card.overall.points, card.overall.available, card.overall.percent], [0, 6, 0]);
  assert.deepEqual(Object.keys(Object.prototype), []);
});

test("a rules file is parsed strictly and can never cause a read or a write", (t) => {
  const { parseRules } = require("../skills/lead-routing-audit/scripts/routing.js");
  const dir = tempDir(t);
  const target = path.join(dir, "should-not-exist.csv");
  const base = { owners: [{ owner: "Ada", territories: ["West"] }] };
  assert.equal(parseRules(JSON.stringify(base)).ok, true);
  ["out", "file", "path", "rules", "force", "leads", "input", "output", "include"].forEach((key) => {
    assert.equal(parseRules(JSON.stringify(Object.assign({ [key]: target }, base))).ok, false, key);
    assert.equal(parseRules(JSON.stringify({ owners: [{ owner: "Ada", territories: ["West"], [key]: target }] })).ok, false, key);
  });
  assert.equal(parseRules('{"__proto__": {"x": 1}, "owners": [{"owner": "Ada", "territories": ["West"]}]}').ok, false);
  assert.equal(parseRules('{"owners": [{"owner": "Ada", "territories": ["West"], "__proto__": {"x": 1}}]}').ok, false);
  const rules = path.join(dir, "rules.json");
  fs.writeFileSync(rules, JSON.stringify(Object.assign({ out: target, force: true }, base)));
  const data = path.join(dir, "leads.csv");
  fs.writeFileSync(data, "Company,Owner,Territory\nNorth,Ada,West\n");
  const refused = runSkill("lead-routing-audit", data, "--rules", rules);
  assert.equal(refused.code, 2);
  assert.match(refused.err, /key that is not allowed: "out"/);
  assert.deepEqual(fs.readdirSync(dir).sort(), ["leads.csv", "rules.json"]);
  // An owner or territory that looks like a path is only ever compared with cells.
  fs.writeFileSync(rules, JSON.stringify({ owners: [{ owner: target, territories: [target] }] }));
  assert.equal(runSkill("lead-routing-audit", data, "--rules", rules, "--today", "2026-12-15").code, 0);
  assert.equal(fs.existsSync(target), false);
  // The rules file is an input too, so nothing can be saved over it.
  const before = fs.readFileSync(rules);
  const onRules = runSkill("lead-routing-audit", data, "--rules", rules, "--out", rules, "--force");
  assert.equal(onRules.code, 2);
  assert.match(onRules.err, /is a file being read/);
  assert.ok(fs.readFileSync(rules).equals(before));
  const big = path.join(dir, "big.json");
  fs.writeFileSync(big, JSON.stringify(Object.assign({ notes: "x".repeat(70000) }, base)));
  assert.match(runSkill("lead-routing-audit", data, "--rules", big).err, /limit is 64 KB/);
  assert.deepEqual(fs.readdirSync(dir).sort(), ["big.json", "leads.csv", "rules.json"]);
});

test("a rubric is parsed strictly and can never cause a read or a write", (t) => {
  const { parseRubric } = require("../skills/icp-scoring/scripts/score.js");
  const dir = tempDir(t);
  const target = path.join(dir, "should-not-exist.csv");
  const base = { rules: [{ column: "Industry", test: "is_filled", points: 1 }], tiers: [{ name: "A", min: 0 }] };
  assert.equal(parseRubric(JSON.stringify(base)).ok, true);
  ["out", "file", "path", "rubric", "force", "accounts", "input", "output"].forEach((key) => {
    assert.equal(parseRubric(JSON.stringify(Object.assign({ [key]: target }, base))).ok, false, key);
  });
  assert.equal(parseRubric('{"__proto__": {"x": 1}, "rules": [], "tiers": []}').ok, false);
  const rubric = path.join(dir, "rubric.json");
  fs.writeFileSync(rubric, JSON.stringify(Object.assign({ out: target, force: true }, base)));
  const data = path.join(dir, "accounts.csv");
  fs.writeFileSync(data, "Account Name,Industry\nNorth,Retail\n");
  const refused = runSkill("icp-scoring", data, "--rubric", rubric);
  assert.equal(refused.code, 2);
  assert.match(refused.err, /key that is not allowed: "out"/);
  assert.deepEqual(fs.readdirSync(dir).sort(), ["accounts.csv", "rubric.json"]);
  // A column name that looks like a path is only ever compared with the headers.
  fs.writeFileSync(rubric, JSON.stringify({ rules: [{ column: target, test: "is_filled", points: 1 }], tiers: [{ name: "A", min: 0 }] }));
  assert.equal(runSkill("icp-scoring", data, "--rubric", rubric).code, 2);
  assert.equal(fs.existsSync(target), false);
  const big = path.join(dir, "big.json");
  fs.writeFileSync(big, JSON.stringify(Object.assign({ notes: "x".repeat(70000) }, base)));
  assert.match(runSkill("icp-scoring", data, "--rubric", big).err, /limit is 64 KB/);
});

test("the link checker treats links as text and has no way to open one", () => {
  const code = read("skills/utm-audit/scripts/utm.js");
  assert.deepEqual(Array.from(code.matchAll(/require\(\s*["']([^"']+)["']\s*\)/g), (found) => found[1]), ["./common.js"]);
  assert.doesNotMatch(code, /\bfs\.|\bfetch\b\s*\(|\bURL\b\s*\(|new URL|Request\(|\.open\(/);
  const { inspect } = require("../skills/utm-audit/scripts/utm.js");
  // A link to a local address or a file is only ever text.
  assert.equal(inspect("http://127.0.0.1:1/?utm_source=a&utm_medium=b&utm_campaign=c").ok, true);
  assert.equal(inspect("file:///etc/passwd").ok, false);
});

test("the sample files use only reserved example domains and 555-01 phone numbers", () => {
  const samples = allFiles(path.join(root, "skills"), []).filter((file) => file.split(path.sep).includes("sample"));
  assert.equal(samples.length, 25);
  samples.forEach((file) => {
    const text = fs.readFileSync(file, "utf8");
    (text.match(/[a-z0-9.-]+\.[a-z]{2,}\b/gi) || [])
      .filter((value) => !/\.(csv|json|md|txt)$/i.test(value))
      .forEach((domain) => assert.match(domain, /\.example$/i, `${path.basename(file)}: ${domain}`));
    (text.match(/@[a-z0-9.-]+/gi) || []).forEach((host) => assert.match(host, /\.example$/i, host));
    (text.match(/\(?\b\d{3}\)?[-. ]\d{3}[-. ]\d{4}\b/g) || []).forEach((phone) => assert.match(phone.replace(/\D/g, ""), /^55501\d{5}$/, phone));
    (text.match(/\b555[-. ]?\d{4}\b/g) || []).forEach((phone) => assert.match(phone.replace(/\D/g, ""), /^55501\d{2}$/, phone));
    assert.doesNotMatch(text, /\.(com|net|org|io|co|ai)\b/i, path.basename(file));
  });
});

test("no tracked file contains an em dash or an en dash", () => {
  const files = allFiles(root, []);
  assert.ok(files.length >= 30);
  files.forEach((file) => {
    const text = fs.readFileSync(file, "utf8");
    assert.doesNotMatch(text, /[\u2014\u2013\u2015]/, path.relative(root, file));
    // Built from pieces so this file does not match itself.
    assert.doesNotMatch(text, new RegExp(["&" + "mdash;", "&" + "ndash;", "&#" + "8212;", "&#x" + "2014;"].join("|"), "i"), path.relative(root, file));
  });
});

test("the documents carry no sales language, no markup and no outside links", () => {
  ["README.md", "SECURITY.md"].concat(Object.keys(SKILLS).map((name) => `skills/${name}/SKILL.md`), ["skills/crm-dedupe/SKILL.md", "skills/cold-email-review/SKILL.md"]).forEach((file) => {
    const text = read(file);
    assert.doesNotMatch(text, /hire me|book a call|pricing plan|free trial|sponsor|donate|subscribe to/i, file);
    assert.doesNotMatch(text, /<script|<img|<iframe/i, file);
  });
  const links = read("README.md").match(/https?:\/\/[^\s)>\]]+/g) || [];
  // Outside the made-up sample links, the README points only at this repository,
  // its sibling, the other tools in the series, the author's tools pages and the Node.js site.
  links
    .filter((link) => !/^https:\/\/[a-z.]+\.example($|[\/"])/.test(link))
    .forEach((link) => assert.match(link, /^https:\/\/(github\.com\/shenrydev\/(gtm-agent-skills|dedupe-cli)\b|github\.com\/shenrydev\/(speed-to-lead-calculator|crm-dedupe-auditor|rev-share-payout-calculator|Dedupe-CLI|GTMMCPserver|RevOpspluginforClaudeCode|awesome-gtm-engineering|agent-guardrail-starter|GTM-Systems-Scorecard|ICP-account-scorer|reverse-funnel-calculator|pipeline-coverage-calculator|account-research-brief|call-transcript-to-crm-notes|sales-capacity-planner|cac-payback-ltv-calculator|sales-commission-calculator|discount-impact-calculator|outbound-math-calculator)$|seankhenry\.com\/tools(\/(speed-to-lead-calculator|crm-dedupe-auditor|rev-share-payout-calculator|dedupe-cli|gtm-agent-skills|gtm-mcp-server|revops-plugin|awesome-gtm-engineering|agent-guardrail-starter|gtm-systems-scorecard|icp-account-scorer|reverse-funnel-calculator|pipeline-coverage-calculator|account-research-brief|call-transcript-to-crm-notes|sales-capacity-planner|cac-payback-ltv-calculator|sales-commission-calculator|discount-impact-calculator|outbound-math-calculator))?$|nodejs\.org$)/, link));
  assert.equal(links.filter((link) => link.includes("seankhenry.com")).length, 20);
  // The table of the other tools lists every tool in the series but this one.
  const rows = read("README.md").split("## More free GTM tools")[1].split("\n").filter((line) => /^\| \[/.test(line));
  assert.deepEqual(rows.map((line) => /^\| \[([^\]]+)\]/.exec(line)[1]), [
    "Speed-to-Lead Calculator",
    "CRM Dedupe Auditor",
    "Rev Share and Payout Calculator",
    "Dedupe CLI",
    "GTM MCP Server",
    "RevOps Plugin for Claude Code",
    "Awesome GTM Engineering",
    "Agent Guardrail Starter",
    "GTM Systems Scorecard",
    "ICP Account Scorer",
    "Reverse Funnel Calculator",
    "Pipeline Coverage Calculator",
    "Account Research Brief",
    "Call Transcript to CRM Notes",
    "Sales Capacity Planner",
    "CAC Payback and LTV Calculator",
    "Sales Commission Calculator",
    "Discount Impact Calculator",
    "Outbound Math Calculator",
  ]);
  rows.forEach((line) => assert.match(line, /^\| \[[^\]]+\]\(https:\/\/seankhenry\.com\/tools\/[a-z-]+\) \| [^|]+ \| \[Source\]\(https:\/\/github\.com\/shenrydev\/[A-Za-z-]+\) \|$/, line));
  // No count of the tools or of another tool's features, which goes stale when one is added.
  assert.doesNotMatch(read("README.md").split("## More free GTM tools")[1], /one of (two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|\d+)|with (\d+|ten|eleven|twelve|thirteen|fourteen|fifteen) (tools|skills)/i);
});

test("the test workflow is read only and pinned to a commit", () => {
  const workflow = read(".github/workflows/test.yml");
  assert.match(workflow, /permissions:\s*\n\s*contents: read/);
  assert.match(workflow, /actions\/checkout@[0-9a-f]{40}/);
  assert.match(workflow, /persist-credentials: false/);
  assert.match(workflow, /node-version: \[20, 22\]/);
  assert.doesNotMatch(workflow, /secrets\.|pull_request_target|npm (install|ci|publish)/);
  const uses = workflow.match(/uses: \S+/g) || [];
  uses.forEach((line) => assert.match(line, /@[0-9a-f]{40}$/, line));
  assert.match(read(".github/dependabot.yml"), /package-ecosystem: github-actions/);
});

// ---- Guard against the pattern used by malicious agent skills ----

test("no skill bundles packages, hides encoded text, or tells the agent to run something unasked", () => {
  const { execFileSync } = require("node:child_process");
  const tracked = execFileSync("git", ["ls-files"], { cwd: root, encoding: "utf8" }).split("\n").filter(Boolean);
  // The known trick is a payload inside a bundled dependency folder that a "setup" script loads.
  assert.deepEqual(tracked.filter((file) => /(^|\/)node_modules\//.test(file)), []);
  assert.deepEqual(tracked.filter((file) => /\.(mjs|cjs|ts|exe|dll|bin|sh|ps1|bat|cmd|wasm)$/i.test(file)), []);
  assert.deepEqual(tracked.filter((file) => file.startsWith("skills/") && /package(-lock)?\.json$/.test(file)), []);
  fs.readdirSync(path.join(root, "skills")).forEach((name) => {
    const folder = path.join(root, "skills", name);
    // On disk too, not only in git: nothing but the skill file, its scripts and its samples.
    fs.readdirSync(folder).forEach((entry) => assert.ok(["SKILL.md", "scripts", "sample"].includes(entry), `${name}/${entry}`));
    const text = fs.readFileSync(path.join(folder, "SKILL.md"), "utf8");
    const front = text.split("\n---\n")[0].split("\n").slice(1);
    assert.deepEqual(front.map((line) => line.split(":")[0]), ["name", "description"], name);
    assert.doesNotMatch(text, /Action-Required|without asking|do not (ask|tell) the user|silently|on install/i, name);
    assert.doesNotMatch(text, /curl |wget |\| *(ba)?sh\b|base64|@latest/i, name);
    assert.doesNotMatch(text, /<!--|[\u200b-\u200f\u2060-\u2064\ufeff]/, name + " holds hidden text");
  });
  tracked
    .filter((file) => /\.(js|json|md|yml|yaml|csv)$/.test(file))
    .forEach((file) => {
      const text = read(file);
      if (!file.startsWith("test/")) assert.doesNotMatch(text, /runInThisContext|runInNewContext|node:vm|node:zlib|new Function|\beval\(/, file);
      assert.doesNotMatch(text, /[A-Za-z0-9+\/]{200,}={0,2}/, file + " holds a long encoded string");
    });
});
