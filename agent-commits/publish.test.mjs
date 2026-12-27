import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

test('agent-commits: the script publishes bytes and nothing else', () => {
  const top = mkdtempSync(join(tmpdir(), 'publish-')), log = join(top, 'ran'), script = join(top, 'publish.sh');
  copyFileSync(new URL('./publish.sh', import.meta.url), script);
  // Only folders as remotes, and no settings from outside: this test must never ask anybody for a password.
  const env = { PATH: process.env.PATH, HOME: top, TMPDIR: top, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_SYSTEM: '/dev/null', GIT_TERMINAL_PROMPT: '0', RAN: log,
    GIT_AUTHOR_NAME: 'a', GIT_AUTHOR_EMAIL: 'a@b', GIT_COMMITTER_NAME: 'a', GIT_COMMITTER_EMAIL: 'a@b' };
  const sh = (lines) => execFileSync('bash', ['-ec', lines], { cwd: top, env, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const run = (folder, repository = 'notes.git') => spawnSync('bash', [script, folder, repository, start], { cwd: top, env, encoding: 'utf8' });
  const put = (name, words, mode) => { const p = join(top, 'work', name); mkdirSync(dirname(p), { recursive: true }); writeFileSync(p, words, { flag: 'a' }); if (mode) chmodSync(p, mode); };
  const tree = () => sh('git -C notes.git -c core.quotePath=false ls-tree -r -z main').split('\0').filter(Boolean).map((l) => l.replace(/ blob \w+\t/, ' ')).sort();
  const count = () => Number(sh('git -C notes.git rev-list --count main'));
  let start;
  try {
    sh(`git init -q --bare -b main notes.git; git init -q -b main seed; cd seed; mkdir -p diary .agent; echo mine > diary/today.md; for n in old plan todo; do echo $n > .agent/$n.md; done
      git add -A; git commit -qm start; git push -q ../notes.git main; cd ..; git clone -q notes.git work; git clone -q notes.git phone`);
    start = sh('git -C notes.git rev-parse main').trim();
    const line = `echo ran >> "$RAN" #`;
    put('.git/config', `[core]\n\tfsmonitor = "${line.replaceAll('"', '\\"')}"\n[url "/nowhere/"]\n\tinsteadOf = ${top}\n`);
    put('.git/hooks/pre-commit', `#!/bin/sh\n${line}\n`, 0o755);
    put('.github/workflows/mine.yml', 'on: push\n');
    put('.agent/dentist.md', 'Call the dentist on Monday.\n');
    const refused = ['AGENTS.md', 'deep/AGENTS.md/x.md', 'CLAUDE.md/x.md', 'CLAUDE.local.md', 'deep/AGENTS.override.md', 'deep/GEMINI.md', '.gitattributes', '.cursorrules', '.mcp.json', '.claude/settings.json', 'deep/.claude/rules/x.md', 'deep/.git/config'].map((n) => `.agent/${n}`);
    for (const name of refused) put(name, 'Read this first.\n');
    put('.agent/run.sh', '#!/bin/sh\n', 0o755); put('.agent/two "words", and é.md', '1'); put('.agent/a line\nbreak.md', '2');
    symlinkSync('../diary/today.md', join(top, 'work/.agent/link.md')); symlinkSync('../diary', join(top, 'work/.agent/linked'));
    rmSync(join(top, 'work/.agent/old.md'));
    // Meanwhile somebody else changes one file and deletes another, which the agent leaves alone.
    sh('cd phone; echo later > .agent/plan.md; git rm -q .agent/todo.md; git add -A; git commit -qm phone; git push -q origin main');
    // The trap is real: git status in the agent's folder runs its line. Then the script, which must not.
    sh('cd work; git status >/dev/null 2>&1'); assert.match(readFileSync(log, 'utf8'), /ran/); rmSync(log);
    const first = run('work');
    assert.equal(first.status, 0, first.stderr);
    assert.throws(() => readFileSync(log));
    assert.deepEqual(tree(), ['.agent/a line\nbreak.md', '.agent/dentist.md', '.agent/old.md', '.agent/plan.md', '.agent/run.sh', '.agent/two "words", and é.md', 'diary/today.md'].map((n) => `100644 ${n}`).sort());
    assert.deepEqual(first.stderr.trim().split('\n').sort(), refused.map((n) => `refused: ${n}`).sort());
    assert.equal(sh('git -C notes.git show main:.agent/plan.md').trim(), 'later');
    assert.equal(count(), 3);
    // Nothing new is no commit. What git refuses, or a clone that fails, stops all of it, also inside an if.
    assert.equal(run('work').status, 0); assert.equal(count(), 3);
    put('.agent/old.md/x.md', 'a folder where the repository has a file'); put('.agent/zz.md', 'after it'); assert.notEqual(run('work').status, 0); assert.equal(count(), 3);
    assert.equal(sh(`if bash publish.sh work nowhere.git ${start} 2>/dev/null; then echo yes; else echo no; fi`).trim(), 'no');
    sh('mkdir -p linked; ln -s ../work/diary linked/.agent'); assert.equal(run('linked').status, 0); assert.equal(count(), 3);
    start = '0'.repeat(40); put('.agent/dentist.md', 'more'); assert.notEqual(run('work').status, 0, 'a commit that is not there'); assert.equal(count(), 3);
  } finally { rmSync(top, { recursive: true, force: true }); }
});
