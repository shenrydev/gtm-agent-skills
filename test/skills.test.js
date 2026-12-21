// Checks that every skill folder is a valid, self-contained skill.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const skillsDir = path.join(root, "skills");
const SKILLS = ["cold-email-review", "crm-dedupe", "icp-scoring", "pipeline-hygiene", "speed-to-lead-audit", "utm-audit"];
const SCRIPTS = { "pipeline-hygiene": "pipeline.js", "speed-to-lead-audit": "response-times.js", "icp-scoring": "score.js", "utm-audit": "utm.js" };
const read = (...parts) => fs.readFileSync(path.join(root, ...parts), "utf8");

// Splits a SKILL.md into its frontmatter lines and its body.
function parts(name) {
  const text = read("skills", name, "SKILL.md");
  const found = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text);
  assert.ok(found, `${name}/SKILL.md must start with frontmatter between --- lines`);
  return { lines: found[1].split("\n"), body: found[2] };
}

test("there are exactly six skills, each in its own folder", () => {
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
    assert.deepEqual(scripts, ["common.js", "csv.js", SCRIPTS[name]].sort());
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
    // Every option the skill teaches is one the script knows.
    const help = read("skills", name, "scripts", SCRIPTS[name]);
    (body.match(/`--[a-z-]+/g) || []).forEach((option) => assert.ok(help.includes(`"${option.slice(1)}"`), `${name} teaches ${option}`));
  });
});

test("each script only loads files from its own folder, so a skill works when copied alone", () => {
  Object.keys(SCRIPTS).forEach((name) => {
    ["common.js", "csv.js", SCRIPTS[name]].forEach((file) => {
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
    assert.equal(copies.length, 4);
    copies.forEach((copy, index) => assert.ok(copy.equals(copies[0]), `${Object.keys(SCRIPTS)[index]}/scripts/${file} differs from the first copy`));
  });
});

test("the two skills without a script have none, and say what they do in its place", () => {
  ["crm-dedupe", "cold-email-review"].forEach((name) => {
    assert.equal(fs.existsSync(path.join(skillsDir, name, "scripts")), false);
    assert.ok(fs.readdirSync(path.join(skillsDir, name, "sample")).length >= 1);
  });
  const dedupe = parts("crm-dedupe");
  const description = dedupe.lines[1];
  assert.match(description, /downloads the tool from GitHub the first time/);
  assert.match(description, /makes no network calls/);
  assert.match(dedupe.body, /makes no network calls/);
  assert.match(dedupe.body, /Tell the user this before the first run/);
  ["audit", "check", "clean", "trend"].forEach((command) => assert.ok(dedupe.body.includes(`npx github:shenrydev/dedupe-cli ${command} `), command));
  assert.match(dedupe.body, /--merge/);
  assert.match(dedupe.body, /--removed removed-rows\.csv/);
  assert.match(dedupe.body, /Strong match/);
  assert.match(dedupe.body, /Needs review/);
  assert.match(dedupe.body, /Never write over the input\. Always write a new file/);
  // No command in the skill forces a replace or pipes anything anywhere.
  (dedupe.body.match(/```bash\n[\s\S]*?```/g) || []).forEach((block) => {
    const lines = block.split("\n").slice(1, -1);
    assert.equal(lines.length, 1);
    assert.match(lines[0], /^npx github:shenrydev\/dedupe-cli (audit|check|clean|trend) "/);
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
  const runs = { "pipeline.js": "pipeline-hygiene", "response-times.js": "speed-to-lead-audit", "score.js": "icp-scoring", "utm.js": "utm-audit" };
  const pairs = Array.from(readme.matchAll(/```bash\n(node skills\/[^\n]+)\n```\n\n```\n([\s\S]*?)\n```/g));
  assert.equal(pairs.length, 5);
  const seen = new Set();
  const before = process.cwd();
  process.chdir(root);
  try {
    pairs.forEach(([, command, shown]) => {
      const words = command.split(" ").slice(1);
      const script = path.basename(words[0]);
      seen.add(script);
      const { run } = require(path.join(root, "skills", runs[script], "scripts", script));
      const out = [];
      assert.equal(run(words.slice(1), { out: (line) => out.push(line), err: (line) => out.push(line) }), 0, command);
      const real = out.join("\n");
      // A block is the whole output, or its first lines when the README says so.
      assert.ok(real === shown || real.startsWith(shown + "\n"), `README output is out of date for: ${command}`);
    });
  } finally {
    process.chdir(before);
  }
  assert.deepEqual(Array.from(seen).sort(), Object.keys(runs).sort());
});
