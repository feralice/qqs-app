const { test } = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const { mkdtempSync, writeFileSync, rmSync } = require("node:fs");
const { join, resolve } = require("node:path");
const { tmpdir } = require("node:os");

const root = resolve(__dirname, "..");
const env = { ...process.env, CLAUDE_PROJECT_DIR: root };

function run(hook, payload) {
  return spawnSync("bash", [join(root, ".claude/hooks", hook)], { input: JSON.stringify(payload), env, encoding: "utf8" });
}

const EM_DASH = String.fromCharCode(0x2014);
const bash = (command) => run("guard-bash.sh", { tool_name: "Bash", tool_input: { command } });

test("guard-bash blocks destructive git commands", () => {
  for (const command of ["git reset --hard HEAD~1", "git clean -fd", "git push --force origin main", "git add -A", "git add ."]) {
    const result = bash(command);
    assert.equal(result.status, 2, command);
    assert.match(result.stderr, /Bloqueado pelo harness/);
  }
});

test("guard-bash lets safe commands through", () => {
  for (const command of ["git status", "git add backend/src/server.ts", "npm run verify", "git diff --stat"]) {
    assert.equal(bash(command).status, 0, command);
  }
});

test("guard-bash enforces Conventional Commits and bans AI co-authorship", () => {
  assert.equal(bash('git commit -m "fix(admin): omitir filtros vazios no histórico"').status, 0);
  assert.equal(bash('git commit -m "ajustes gerais"').status, 2);
  assert.equal(bash('git commit -m "feat(api): nova rota\n\nCo-Authored-By: Claude <noreply@anthropic.com>"').status, 2);
  assert.equal(bash('git commit -m "feat(api): rota ' + EM_DASH + ' nova"').status, 2);
});

test("post-edit rejects the em dash and accepts clean files", () => {
  const dir = mkdtempSync(join(tmpdir(), "hook-"));
  try {
    const dirty = join(dir, "nota.md");
    const clean = join(dir, "limpa.md");
    writeFileSync(dirty, `texto ${EM_DASH} com travessão`);
    writeFileSync(clean, "texto: sem travessão");
    const bad = run("post-edit.sh", { tool_input: { file_path: dirty } });
    assert.equal(bad.status, 2);
    assert.match(bad.stderr, /travessão/);
    assert.equal(run("post-edit.sh", { tool_input: { file_path: clean } }).status, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("post-edit runs ESLint on TypeScript files", () => {
  const dir = mkdtempSync(join(root, "frontend", ".hook-"));
  try {
    const bad = join(dir, "ruim.ts");
    writeFileSync(bad, "var x = 1;\nconsole.log(x);\n");
    const result = run("post-edit.sh", { tool_input: { file_path: bad } });
    assert.equal(result.status, 2);
    assert.match(result.stderr, /ESLint reprovou/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("on-stop does not loop when the stop hook is already active", () => {
  assert.equal(run("on-stop.sh", { stop_hook_active: true }).status, 0);
});
