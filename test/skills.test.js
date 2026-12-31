// Checks that every skill folder is a valid, self-contained skill.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const skillsDir = path.join(root, "skills");
const SKILLS = [
  "cac-payback-ltv",
  "cold-email-review",
  "crm-dedupe",
  "forecast-check",
  "funnel-conversion",
  "gtm-systems-scorecard",
  "icp-scoring",
  "lead-routing-audit",
  "pipeline-coverage",
  "pipeline-hygiene",
  "renewal-calendar",
  "reverse-funnel",
  "sales-capacity",
  "sales-commission",
  "sales-cycle-length",
  "snapshot-diff",
  "speed-to-lead-audit",
  "territory-balance",
  "utm-audit",
  "win-loss-summary",
];
const SCRIPTS = {
  "pipeline-hygiene": "pipeline.js",
  "speed-to-lead-audit": "response-times.js",
  "icp-scoring": "score.js",
  "utm-audit": "utm.js",
  "lead-routing-audit": "routing.js",
  "forecast-check": "forecast.js",
  "territory-balance": "balance.js",
  "win-loss-summary": "win-loss.js",
  "funnel-conversion": "funnel.js",
  "sales-cycle-length": "cycle.js",
  "reverse-funnel": "reverse-funnel.js",
  "pipeline-coverage": "coverage.js",
  "gtm-systems-scorecard": "scorecard.js",
  "sales-capacity": "capacity.js",
  "cac-payback-ltv": "cac-ltv.js",
  "sales-commission": "commission.js",
  "snapshot-diff": "diff.js",
  "renewal-calendar": "renewals.js",
};
// A script may also carry a file of fixed content that it loads. The scorecard
// keeps its thirty questions in one. Such a file holds data and loads nothing.
// The two calculators each keep their math in one, which loads nothing and
// is the same file, byte for byte, as in the GTM MCP Server. So do the
// commission, snapshot diff and renewal scripts.
const DATA = {
  "gtm-systems-scorecard": ["questions.js"],
  "sales-capacity": ["capacity-plan.js"],
  "cac-payback-ltv": ["ltv-model.js"],
  "sales-commission": ["commission-plan.js"],
  "snapshot-diff": ["export-diff.js"],
  "renewal-calendar": ["renewal-calendar.js"],
};
const filesOf = (name) => ["common.js", "csv.js", SCRIPTS[name]].concat(DATA[name] || []);
// The scripts whose answer depends on what day it is. Each takes --today.
const DATED = ["forecast-check", "lead-routing-audit", "pipeline-coverage", "pipeline-hygiene", "renewal-calendar", "reverse-funnel", "win-loss-summary"];
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");

// Runs a function with the clock moved a year and a day on, so a number that
// depends on the calendar shows up as a difference.
function onAnotherDay(work) {
  const RealDate = Date;
  const later = RealDate.now() + 366 * 24 * 60 * 60 * 1000;
  global.Date = class extends RealDate {
    constructor(...values) {
      if (values.length === 0) super(later);
      else super(...values);
    }
    static now() {
      return later;
    }
  };
  try {
    return work();
  } finally {
    global.Date = RealDate;
  }
}

// Splits a SKILL.md into its frontmatter lines and its body.
function parts(name) {
  const text = read("skills", name, "SKILL.md");
  const found = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  assert.ok(found, `${name}/SKILL.md must start with frontmatter between --- lines`);
  return { lines: found[1].split("\n"), body: found[2] };
}

test("there are exactly twenty skills, each in its own folder", () => {
  const folders = fs
    .readdirSync(skillsDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  assert.deepEqual(folders, SKILLS);
  assert.deepEqual(fs.readdirSync(skillsDir).sort(), SKILLS, "nothing but skill folders in skills/");
});

SKILLS.forEach((name) => {
  test(`${name}: frontmatter has exactly a name and a description`, () => {
    const { lines } = parts(name);
    assert.equal(lines.length, 2, "two lines: name and description, each on one line");
    assert.equal(lines[0], `name: ${name}`);
    assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    assert.ok(name.length <= 64);
    assert.match(lines[1], /^description: \S/);
    const description = lines[1].slice("description: ".length);
    assert.ok(description.length <= 1024, `description is ${description.length} characters`);
    assert.ok(description.length >= 200, "description says what the skill does and when to use it");
    assert.match(description, /Use when/);
    // Written as a plain YAML value, so it must not hold anything YAML would read as syntax.
    assert.doesNotMatch(description, /: | #|^[\s"'>|&*!%@`\[{-]|\s$/);
  });

  test(`${name}: the body tells the agent when to use it, what to report and what never to do`, () => {
    const { body } = parts(name);
    assert.match(body, /^\n# \S/, "starts with a title");
    assert.match(body, /\n## When to use this\n/);
    assert.match(body, /\n## What to ask the user for\n|ask for it/i);
    assert.match(body, /\n## What to report back\n|\n## Output format\n/);
    assert.match(body, /\n## Never\n/);
    const never = body.slice(body.indexOf("\n## Never\n"));
    assert.match(never, /Never upload/);
    assert.match(never, /Never invent/);
    assert.match(never, /Say plainly what was not checked/);
    assert.ok(body.split("\n").length <= 150, `body is ${body.split("\n").length} lines`);
  });
});

Object.keys(SCRIPTS).forEach((name) => {
  test(`${name}: has its script, its own helpers, a sample, and names them in SKILL.md`, () => {
    const scripts = fs.readdirSync(path.join(skillsDir, name, "scripts")).sort();
    assert.deepEqual(scripts, filesOf(name).sort());
    assert.ok(fs.readdirSync(path.join(skillsDir, name, "sample")).length >= 1);
    const { body } = parts(name);
    assert.ok(body.includes(`scripts/${SCRIPTS[name]}`));
    assert.match(body, /Never edit the input file/);
    assert.match(body, /Do not pass `--force` unless the user asks/);
    assert.match(body, /--out /);
    assert.match(body, /Node 20 or newer/);
    // Every command in the skill runs the skill's own script and nothing else.
    const commands = body.match(/```bash\n[\s\S]*?```/g) || [];
    assert.ok(commands.length >= 2);
    commands.forEach((block) => {
      const lines = block.split("\n").slice(1, -1);
      assert.equal(lines.length, 1, "one command per block");
      assert.ok(lines[0].startsWith(`node ~/.claude/skills/${name}/scripts/${SCRIPTS[name]} `), lines[0]);
      assert.doesNotMatch(lines[0], /[;&|<>`$]|--force/, lines[0]);
    });
    // One line says when to ask for JSON, and the script takes the option.
    const jsonLines = body.split("\n").filter((line) => line.includes("`--json`"));
    assert.equal(jsonLines.length, 1, `${name} says when to use --json once`);
    assert.match(jsonLines[0], /^- `--json` prints the same numbers as one JSON object\. Use it when /);
    // Every option the skill teaches is one the script knows.
    const help = read("skills", name, "scripts", SCRIPTS[name]);
    (body.match(/`--[a-z-]+/g) || []).forEach((option) => assert.ok(help.includes(`"${option.slice(1)}"`), `${name} teaches ${option}`));
  });
});

test("each script only loads files from its own folder, so a skill works when copied alone", () => {
  Object.keys(SCRIPTS).forEach((name) => {
    filesOf(name).forEach((file) => {
      const code = read("skills", name, "scripts", file);
      for (const found of code.matchAll(/require\(\s*["']([^"']+)["']\s*\)/g)) {
        if (found[1].startsWith("node:")) continue;
        assert.match(found[1], /^\.\/[a-z-]+\.js$/, `${name}/${file} loads ${found[1]}`);
        assert.ok(fs.existsSync(path.join(skillsDir, name, "scripts", found[1])), `${name}/${file} loads ${found[1]}`);
      }
      assert.doesNotMatch(code, /__dirname|__filename|process\.cwd|\.\.\//, `${name}/${file} reaches outside its folder`);
    });
  });
});

test("the copies of csv.js and common.js are byte-identical in every skill", () => {
  ["csv.js", "common.js"].forEach((file) => {
    const copies = Object.keys(SCRIPTS).map((name) => fs.readFileSync(path.join(skillsDir, name, "scripts", file)));
    assert.equal(copies.length, 18);
    copies.forEach((copy, index) => assert.ok(copy.equals(copies[0]), `${Object.keys(SCRIPTS)[index]}/scripts/${file} differs from the first copy`));
  });
});

test("the two skills without a script have none, and say what they do in its place", () => {
  ["crm-dedupe", "cold-email-review"].forEach((name) => {
    assert.equal(fs.existsSync(path.join(skillsDir, name, "scripts")), false);
    assert.ok(fs.readdirSync(path.join(skillsDir, name, "sample")).length >= 1);
  });
  const dedupe = parts("crm-dedupe");
  // The tool is fetched at one exact commit, never at "whatever is there today".
  const pins = dedupe.body.match(/npx \S+/g) || [];
  assert.ok(pins.length >= 5);
  pins.forEach((pin) => assert.match(pin, /^npx https:\/\/github\.com\/shenrydev\/dedupe-cli\/archive\/[0-9a-f]{40}\.tar\.gz$/, pin));
  assert.equal(new Set(pins).size, 1);
  const PINNED = pins[0];
  assert.doesNotMatch(dedupe.body, /npx github:|npx -y|@latest/);
  const description = dedupe.lines[1];
  assert.match(description, /downloads the tool from GitHub the first time/);
  assert.match(description, /makes no network calls/);
  assert.match(dedupe.body, /makes no network calls/);
  assert.match(dedupe.body, /Tell the user this before the first run/);
  ["audit", "check", "clean", "trend"].forEach((command) => assert.ok(dedupe.body.includes(`${PINNED} ${command} `), command));
  assert.match(dedupe.body, /--merge/);
  assert.match(dedupe.body, /--removed removed-rows\.csv/);
  assert.match(dedupe.body, /Strong match/);
  assert.match(dedupe.body, /Needs review/);
  assert.match(dedupe.body, /Never write over the input\. Always write a new file/);
  // No command in the skill forces a replace or pipes anything anywhere.
  (dedupe.body.match(/```bash\n[\s\S]*?```/g) || []).forEach((block) => {
    const lines = block.split("\n").slice(1, -1);
    assert.equal(lines.length, 1);
    assert.ok(lines[0].startsWith(PINNED + " "), lines[0]);
    assert.match(lines[0].slice(PINNED.length), /^ (audit|check|clean|trend) "/);
    assert.doesNotMatch(lines[0], /[;&|<>`$]|--force|--include-possible/);
  });

  const email = parts("cold-email-review");
  assert.match(email.body, /This skill has no script/);
  ["### What works", "### What to change", "### Rewritten version", "### What I could not verify"].forEach((heading) => assert.ok(email.body.includes(heading), heading));
  assert.match(email.body, /check with the user's counsel/);
  assert.match(email.body, /not legal advice/);
  assert.match(email.body, /Never send the email/);
  assert.doesNotMatch(email.body, /```bash/);
});

test("the README lists every skill and every sample command names a file that exists", () => {
  const readme = read("README.md");
  SKILLS.forEach((name) => assert.ok(readme.includes(`skills/${name}`), name));
  const commands = Array.from(readme.matchAll(/```bash\n([\s\S]*?)```/g), (found) => found[1].trim());
  assert.ok(commands.length >= 10);
  commands.forEach((command) => assert.equal(command.split("\n").length, 1, `one command per block: ${command}`));
  commands
    .filter((command) => command.startsWith("node skills/"))
    .forEach((command) => {
      command
        .split(" ")
        .filter((word) => word.startsWith("skills/"))
        .forEach((file) => assert.ok(fs.existsSync(path.join(root, file)), `${file} in: ${command}`));
    });
});

test("every sample output in the README is what the script really prints", () => {
  const readme = read("README.md");
  const runs = Object.fromEntries(Object.keys(SCRIPTS).map((name) => [SCRIPTS[name], name]));
  const pairs = Array.from(readme.matchAll(/```bash\n(node skills\/[^\n]+)\n```\n\n```\n([\s\S]*?)\n```/g));
  assert.equal(pairs.length, 19);
  const seen = new Set();
  const before = process.cwd();
  process.chdir(root);
  try {
    pairs.forEach(([, command, shown]) => {
      const words = command.split(" ").slice(1);
      const script = path.basename(words[0]);
      seen.add(script);
      const { run } = require(path.join(root, "skills", runs[script], "scripts", script));
      const once = () => {
        const out = [];
        assert.equal(run(words.slice(1), { out: (line) => out.push(line), err: (line) => out.push(line) }), 0, command);
        return out.join("\n");
      };
      const real = once();
      // A year from now the same command still prints the same thing.
      assert.equal(onAnotherDay(once), real, `README output depends on the calendar for: ${command}`);
      // The command is run exactly as the README gives it, so a script that
      // counts days must have been given its date there.
      assert.doesNotMatch(real, /this machine's date/, `README command falls back on the clock: ${command}`);
      if (DATED.includes(runs[script])) assert.match(real, /^Today: \d{4}-\d{2}-\d{2}$/m, command);
      // A block is the whole output, or its first lines when the README says so.
      assert.ok(real === shown || real.startsWith(shown + "\n"), `README output is out of date for: ${command}`);
    });
  } finally {
    process.chdir(before);
  }
  assert.deepEqual(Array.from(seen).sort(), Object.keys(runs).sort());
});

// The commands a reader is shown, as lists of words: every one in the README
// and in each SKILL.md that runs one of the scripts.
function shownCommands(name) {
  const fromReadme = Array.from(read("README.md").matchAll(/```bash\n([^\n]+)\n```/g), (found) => found[1]).filter((command) => command.startsWith(`node skills/${name}/scripts/${SCRIPTS[name]} `));
  const fromSkill = Array.from(parts(name).body.matchAll(/```bash\n([^\n]+)\n```/g), (found) => found[1]);
  return { fromReadme, fromSkill };
}

test("only the scripts that take --today can read the clock, and only to fill in a missing --today", () => {
  const takesToday = Object.keys(SCRIPTS).filter((name) => read("skills", name, "scripts", SCRIPTS[name]).includes('"--today"'));
  assert.deepEqual(takesToday.sort(), DATED);
  Object.keys(SCRIPTS).forEach((name) => {
    const code = read("skills", name, "scripts", SCRIPTS[name]);
    // No script asks for the time itself. The one place that does is localToday in common.js.
    assert.doesNotMatch(code, /Date\.now|new Date\(\s*\)|performance\.|hrtime/, `${name} reads the clock`);
    assert.equal(code.includes("localToday"), DATED.includes(name), `${name} and today's date`);
    if (DATED.includes(name)) {
      assert.equal((code.match(/localToday/g) || []).length, 1, `${name} reads today's date once`);
      assert.match(code, /this machine's date\. Pass --today to fix it\./, `${name} says when it used the machine's date`);
    }
  });
  const common = read("skills", "pipeline-hygiene", "scripts", "common.js");
  assert.equal((common.match(/new Date\(\s*\)/g) || []).length, 1);
  assert.doesNotMatch(common, /Date\.now|performance\.|hrtime/);
  assert.match(common.slice(common.indexOf("function localToday("), common.indexOf("function dayNumber(")), /new Date\(\)/);
});

test("every command shown for a script that counts days passes a fixed --today", () => {
  DATED.forEach((name) => {
    const { fromReadme, fromSkill } = shownCommands(name);
    const commands = fromReadme.concat(fromSkill).filter((command) => !/ --help$/.test(command));
    assert.ok(fromReadme.length >= 1 && fromSkill.length >= 2, `${name} is shown in the README and its SKILL.md`);
    commands.forEach((command) => {
      assert.match(command, / --today \d{4}-\d{2}-\d{2}( |$)/, `no fixed --today in: ${command}`);
      // Any other date an option takes is written out too, never left to the calendar.
      (command.match(/ --[a-z-]*(date|end|start|since|until)[a-z-]* \S+/g) || [])
        .filter((option) => !/^ --(close-date|stage-date) /.test(option))
        .forEach((option) => assert.match(option, / \d{4}-\d{2}-\d{2}$/, `${option.trim()} in: ${command}`));
    });
    // The SKILL.md tells the agent to do the same on the user's file.
    assert.match(parts(name).body, /always pass it with `--today` so the same file gives the same answer later/, name);
  });
});

test("the sample command in every SKILL.md runs as written and gives the same answer on any day", () => {
  Object.keys(SCRIPTS).forEach((name) => {
    const home = `~/.claude/skills/${name}/`;
    const samples = shownCommands(name).fromSkill.filter((command) => command.includes(`${home}sample/`));
    assert.equal(samples.length, 1, `${name} has one sample command`);
    const words = samples[0]
      .split(" ")
      .slice(2)
      .map((word) => (word.startsWith(home) ? path.join(skillsDir, name, ...word.slice(home.length).split("/")) : word));
    const { run } = require(path.join(skillsDir, name, "scripts", SCRIPTS[name]));
    const once = () => {
      const out = [];
      assert.equal(run(words, { out: (line) => out.push(line), err: (line) => out.push(line) }), 0, samples[0]);
      return out.join("\n");
    };
    const real = once();
    assert.doesNotMatch(real, /this machine's date/, samples[0]);
    if (DATED.includes(name)) assert.match(real, /^Today: \d{4}-\d{2}-\d{2}$/m, samples[0]);
    assert.equal(onAnotherDay(once), real, `${name} gives a different answer on another day`);
  });
});

test("the four skills that write their own input file say when a file may be corrected, and never tell the agent to rewrite the user's", () => {
  ["gtm-systems-scorecard", "reverse-funnel", "sales-capacity", "cac-payback-ltv"].forEach((name) => {
    const { body } = parts(name);
    const never = body.slice(body.indexOf("\n## Never\n"));
    assert.match(never, /Never edit the input file when it is one the user gave you\. A file you wrote for this skill may be corrected, but only after the user agrees to the change\./, name);
    // Outside the Never section, a correction is tied to a file the skill wrote or to a new copy.
    const before = body.slice(0, body.indexOf("\n## Never\n"));
    assert.doesNotMatch(before, /Fix the answers file with the user/, name);
    before.split("\n").filter((line) => /\b(fix|correct|change|edit|rewrite|update)\b[^.]*\bfile\b/i.test(line)).forEach((line) => assert.match(line, /you wrote|new file|new copy/, `${name}: ${line}`));
  });
  const scorecard = parts("gtm-systems-scorecard").body;
  assert.match(scorecard, /If you wrote the answers file for this skill, correct it once the user agrees to the change and run it again\. If the user gave you the file, do not edit it/);
  const reverse = parts("reverse-funnel").body;
  assert.match(reverse, /write a second stages file as a new file with the rate the user gives/);
  assert.doesNotMatch(reverse, /Run it twice and compare/);
});

// A header, a stage name or an owner name comes from the user's file, and a
// shell reads some characters in it as commands. Every skill that runs a
// command says how such a value is passed.
const QUOTE_RULE =
  "- Never put a value taken from a file, such as a header, a stage or an owner name, into a command as it is. Pass it in single quotes. If it holds a single quote, a backtick or a dollar sign, stop and ask the user. When a header looks odd, name the column by its position.";

test("every skill that runs a command says how a value taken from a file is passed to it", () => {
  SKILLS.filter((name) => name !== "cold-email-review").forEach((name) => {
    const { body } = parts(name);
    const never = body.slice(body.indexOf("\n## Never\n"));
    assert.equal(never.split("\n").filter((line) => line === QUOTE_RULE).length, 1, name);
  });
  // The one skill that runs no command has no such line.
  assert.ok(!parts("cold-email-review").body.includes("single quotes"));
});
