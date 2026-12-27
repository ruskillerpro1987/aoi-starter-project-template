import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '../..');
const GIT_BIN = process.platform === 'win32' && fs.existsSync('C:\\Program Files\\Git\\cmd\\git.exe')
  ? 'C:\\Program Files\\Git\\cmd\\git.exe'
  : 'git';

function cleanEnv() {
  const env = { ...process.env };
  delete env.EVIDENCE_RUN;
  delete env.GIT_DIR;
  delete env.GIT_WORK_TREE;
  delete env.GIT_INDEX_FILE;
  delete env.NODE_TEST_CONTEXT;
  return env;
}

function runCmd(bin, args, cwd, input) {
  return spawnSync(bin, args, {
    cwd,
    env: cleanEnv(),
    encoding: 'utf8',
    input,
    maxBuffer: 64 * 1024 * 1024,
  });
}

function git(args, cwd, input) {
  const r = runCmd(GIT_BIN, args, cwd, input);
  assert.equal(r.status, 0, `git ${args.join(' ')} failed (exit ${r.status}):\n${r.stdout}\n${r.stderr}`);
  return r.stdout;
}

function writeRepoFile(repoDir, relPath, content) {
  const full = path.join(repoDir, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, content, 'utf8');
}

function commitWithMessage(repoDir, files, message, { allowEmpty = false } = {}) {
  if (files.length > 0) {
    git(['add', ...files], repoDir);
  }
  const args = ['commit'];
  if (allowEmpty) args.push('--allow-empty');
  args.push('-F', '-');
  git(args, repoDir, message);
  const fullSha = git(['rev-parse', 'HEAD'], repoDir).trim();
  return { sha: fullSha, short: fullSha.slice(0, 7) };
}

function copyProjectScripts(repoDir) {
  const srcScripts = path.join(PROJECT_ROOT, 'scripts');
  const dstScripts = path.join(repoDir, 'scripts');
  fs.mkdirSync(dstScripts, { recursive: true });
  for (const entry of fs.readdirSync(srcScripts, { withFileTypes: true })) {
    if (!entry.isFile()) continue;
    if (entry.name.endsWith('.mjs') || entry.name === 'evidence.config.json' || entry.name === 'roles.config.json') {
      fs.copyFileSync(path.join(srcScripts, entry.name), path.join(dstScripts, entry.name));
    }
  }
}

function createTempRepo() {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aoi-vt-'));
  git(['init'], tmpDir);
  git(['config', 'user.name', 'Test Runner'], tmpDir);
  git(['config', 'user.email', 'test@example.com'], tmpDir);
  git(['config', 'commit.gpgsign', 'false'], tmpDir);
  git(['config', 'core.autocrlf', 'false'], tmpDir);

  copyProjectScripts(tmpDir);
  writeRepoFile(
    tmpDir,
    '.gitignore',
    'artifacts/test-evidence/runs/\nartifacts/test-evidence/.mutation/\nartifacts/test-evidence/.log.lock\nartifacts/test-evidence/RUN_LOG.*.md\n',
  );
  const base = commitWithMessage(tmpDir, ['.gitignore', 'scripts'], 'chore: base\n\nRole: orchestrator\n');
  return { tmpDir, baseSha: base.sha };
}

function removeTempRepo(tmpDir) {
  fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
}

const STUB_CALC = `// CONTRACT-STUB
export function add(a, b) {
  throw new Error('not implemented');
}

export function isPositive(n) {
  throw new Error('not implemented');
}

export function clampMin(x, min) {
  throw new Error('not implemented');
}
`;

const IMPL_CALC = `export function add(a, b) {
  return a + b;
}

export function isPositive(n) {
  return n > 0;
}

export function clampMin(x, min) {
  return x < min ? min : x;
}
`;

const CALC_TEST = `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { add, isPositive, clampMin } from '../../src/calc.mjs';

test('add sums two numbers', () => {
  assert.equal(add(2, 3), 5);
});

test('isPositive checks strict > 0', () => {
  assert.equal(isPositive(0), false);
  assert.equal(isPositive(4), true);
  assert.equal(isPositive(-2), false);
});

test('clampMin clamps values below min', () => {
  assert.equal(clampMin(5, 2), 5);
  assert.equal(clampMin(1, 2), 2);
});
`;

const MUTATIONS_KILLED = [
  { find: 'a + b', replace: 'a - b', label: 'add -> sub' },
  { find: 'return a + b;', replace: 'return a * b;', label: 'add -> mul' },
  { find: 'n > 0', replace: 'n >= 0', label: 'strict > 0' },
  { find: 'return n > 0;', replace: 'return n < 0;', label: 'flip sign' },
];

const MUTATION_SURVIVED = { find: 'x < min', replace: 'x <= min', label: 'clamp boundary' };

function runMutation(repoDir, { find, replace, label }, { exitCodeOnly = false } = {}) {
  return runCmd(
    process.execPath,
    [
      'scripts/mutation_check.mjs',
      '--file', 'src/calc.mjs',
      '--find', find,
      '--replace', replace,
      '--label', label,
      ...(exitCodeOnly ? ['--exit-code-only'] : []),
      '--',
      'node --test scripts/tests/*.test.mjs',
    ],
    repoDir,
  );
}

function runVerifyViaEvidence(repoDir, baseSha, label = 'verify') {
  return runCmd(
    process.execPath,
    ['scripts/evidence.mjs', '--label', label, '--', `node scripts/verify_task.mjs --base ${baseSha}`],
    repoDir,
  );
}

function runBatch(repoDir, mutations) {
  writeRepoFile(repoDir, 'artifacts/test-evidence/.mutation/1.1.json', JSON.stringify(mutations.map((m) => ({ file: 'src/calc.mjs', ...m }))));
  return runCmd(
    process.execPath,
    ['scripts/mutation_check.mjs', '--batch', 'artifacts/test-evidence/.mutation/1.1.json', '--', 'node --test scripts/tests/*.test.mjs'],
    repoDir,
  );
}

function setupCycle(repoDir, { killedCount = 4, includeSurvived = false, exitCodeOnly = false, asBatch = false } = {}) {
  // 1. Orchestrator: ТЗ и заготовка CONTRACT-STUB
  writeRepoFile(repoDir, 'docs/tasks/1.1.md', '# Задача 1.1\n');
  writeRepoFile(repoDir, 'src/calc.mjs', STUB_CALC);
  commitWithMessage(repoDir, ['docs/tasks/1.1.md', 'src/calc.mjs'], 'docs: stub 1.1\n\nRole: orchestrator\n');

  // 2. Tester: тесты и красный прогон
  writeRepoFile(repoDir, 'scripts/tests/calc.test.mjs', CALC_TEST);
  commitWithMessage(repoDir, ['scripts/tests/calc.test.mjs'], 'test: 1.1\n\nRole: tester\n');
  const red = runCmd(
    process.execPath,
    ['scripts/evidence.mjs', '--label', 'red', '--', 'node --test scripts/tests/*.test.mjs'],
    repoDir,
  );
  assert.equal(red.status, 1, `ожидался красный прогон (exit 1), получено ${red.status}:\n${red.stdout}`);
  assert.match(red.stdout, /not implemented/);

  // 3. Builder: реализация, зелёный прогон, мутации, capture
  writeRepoFile(repoDir, 'src/calc.mjs', IMPL_CALC);
  const fCommit = commitWithMessage(repoDir, ['src/calc.mjs'], 'feat: 1.1\n\nRole: builder\n');

  const green = runCmd(
    process.execPath,
    ['scripts/evidence.mjs', '--label', 'green', '--', 'node --test scripts/tests/*.test.mjs'],
    repoDir,
  );
  assert.equal(green.status, 0, `ожидался зелёный прогон (exit 0), получено ${green.status}:\n${green.stdout}`);

  if (asBatch) {
    const bRes = runBatch(repoDir, MUTATIONS_KILLED.slice(0, killedCount));
    assert.equal(bRes.status, 0, `пакет должен быть KILLED целиком (exit 0), получено ${bRes.status}:\n${bRes.stdout}\n${bRes.stderr}`);
  }
  for (let i = 0; i < killedCount && !asBatch; i++) {
    const mRes = runMutation(repoDir, MUTATIONS_KILLED[i], { exitCodeOnly });
    assert.equal(mRes.status, 0, `мутация #${i + 1} должна быть KILLED (exit 0), получено ${mRes.status}:\n${mRes.stdout}\n${mRes.stderr}`);
    assert.match(mRes.stdout, /KILLED/);
  }

  let survivedMutId = null;
  if (includeSurvived) {
    const sRes = runMutation(repoDir, MUTATION_SURVIVED);
    assert.equal(sRes.status, 1, `мутация должна быть SURVIVED (exit 1), получено ${sRes.status}:\n${sRes.stdout}\n${sRes.stderr}`);
    const m = sRes.stdout.match(/\[(MUT-\d+)\]|(MUT-\d+): SURVIVED/);
    assert.ok(m, `не найден ID выжившей мутации в выводе: ${sRes.stdout}`);
    survivedMutId = m[1] || m[2];
  }

  const cap = runCmd(process.execPath, ['scripts/capture_evidence.mjs'], repoDir);
  assert.equal(cap.status, 0, `capture_evidence должен вернуть 0, получено ${cap.status}:\n${cap.stdout}\n${cap.stderr}`);
  assert.match(cap.stdout, /COUNT OK/);

  commitWithMessage(
    repoDir,
    ['artifacts/test-evidence/RUN_LOG.md', 'artifacts/test-evidence/SCRIPTS_RESULTS.md'],
    'chore: capture evidence 1.1\n\nRole: builder\n',
  );

  return { fCommit, survivedMutId };
}

// --- П1 ---
test('П1: Mutation-Exempt в последнем абзаце коммита Role: orchestrator освобождает файл', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    setupCycle(tmpDir, { killedCount: 0 });
    commitWithMessage(
      tmpDir,
      [],
      'chore: exempt src/calc.mjs\n\nMutation-Exempt: src/calc.mjs — тривиальная логика\nRole: orchestrator\n',
      { allowEmpty: true },
    );

    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 0, `ожидался exit 0, получено ${res.status}:\n${res.stdout}\n${res.stderr}`);
    assert.ok(
      res.stdout.includes('~ мутации для src/calc.mjs не требуются по трейлеру Mutation-Exempt: тривиальная логика — освобождено с одобрения человека'),
      `нет точного предупреждения об освобождении:\n${res.stdout}`,
    );
    assert.ok(!res.stdout.includes('аудитор'), `в выводе не должно быть слова «аудитор»:\n${res.stdout}`);
    assert.ok(!res.stdout.includes('✘ Мутации [src/calc.mjs]'), `не должно быть ошибки мутаций:\n${res.stdout}`);
    assert.ok(res.stdout.includes('TASK DONE'), `ожидался TASK DONE:\n${res.stdout}`);
  } finally {
    removeTempRepo(tmpDir);
  }
});

test('П1 граничный 1: Role: orchestrator в теле, в последнем абзаце Role: builder — файл не освобождается', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    setupCycle(tmpDir, { killedCount: 0 });
    commitWithMessage(
      tmpDir,
      [],
      'chore: fake orchestrator in body\n\nRole: orchestrator\n\nMutation-Exempt: src/calc.mjs — попытка в теле\nRole: builder\n',
      { allowEmpty: true },
    );

    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 1, `ожидался exit 1, получено ${res.status}:\n${res.stdout}`);
    assert.ok(res.stdout.includes('✘ Мутации [src/calc.mjs]'), `ожидалась ✘ Мутации [src/calc.mjs]:\n${res.stdout}`);
    assert.ok(!res.stdout.includes('мутации для src/calc.mjs не требуются'), `файл не должен быть освобождён:\n${res.stdout}`);
    assert.ok(res.stdout.includes('TASK NOT DONE'), `ожидался TASK NOT DONE:\n${res.stdout}`);
  } finally {
    removeTempRepo(tmpDir);
  }
});

test('П1 граничный 2: Mutation-Exempt в теле, в последнем абзаце только Role: orchestrator — файл не освобождается', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    setupCycle(tmpDir, { killedCount: 0 });
    commitWithMessage(
      tmpDir,
      [],
      'chore: exempt not in trailer paragraph\n\nMutation-Exempt: src/calc.mjs — в теле коммита\n\nRole: orchestrator\n',
      { allowEmpty: true },
    );

    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 1, `ожидался exit 1, получено ${res.status}:\n${res.stdout}`);
    assert.ok(res.stdout.includes('✘ Мутации [src/calc.mjs]'), `ожидалась ✘ Мутации [src/calc.mjs]:\n${res.stdout}`);
    assert.ok(!res.stdout.includes('мутации для src/calc.mjs не требуются'), `файл не должен быть освобождён:\n${res.stdout}`);
    assert.ok(res.stdout.includes('TASK NOT DONE'), `ожидался TASK NOT DONE:\n${res.stdout}`);
  } finally {
    removeTempRepo(tmpDir);
  }
});

test('П1 граничный 3: в последнем абзаце смешаны Role: orchestrator и Role: builder — файл не освобождается', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    setupCycle(tmpDir, { killedCount: 0 });
    commitWithMessage(
      tmpDir,
      [],
      'chore: mixed roles in trailer\n\nMutation-Exempt: src/calc.mjs — смешанные роли\nRole: orchestrator\nRole: builder\n',
      { allowEmpty: true },
    );

    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 1, `ожидался exit 1, получено ${res.status}:\n${res.stdout}`);
    assert.ok(res.stdout.includes('✘ Мутации [src/calc.mjs]'), `ожидалась ✘ Мутации [src/calc.mjs]:\n${res.stdout}`);
    assert.ok(!res.stdout.includes('мутации для src/calc.mjs не требуются'), `файл не должен быть освобождён:\n${res.stdout}`);
    assert.ok(res.stdout.includes('TASK NOT DONE'), `ожидался TASK NOT DONE:\n${res.stdout}`);
  } finally {
    removeTempRepo(tmpDir);
  }
});

// --- П2 ---
test('П2а: Mutation-Exempt файла от Role: builder отклоняется с причиной «освобождение файла не от оркестратора»', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    setupCycle(tmpDir, { killedCount: 0 });
    const exemptCommit = commitWithMessage(
      tmpDir,
      [],
      'chore: builder self exempt\n\nMutation-Exempt: src/calc.mjs — самоосвобождение\nRole: builder\n',
      { allowEmpty: true },
    );

    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 1, `ожидался exit 1, получено ${res.status}:\n${res.stdout}`);
    assert.ok(res.stdout.includes('✘ Мутации [src/calc.mjs]'), `ожидалась ✘ Мутации [src/calc.mjs]:\n${res.stdout}`);
    assert.ok(res.stdout.includes('✘ Покрытие выживших мутаций'), `ожидалась ✘ Покрытие выживших мутаций:\n${res.stdout}`);
    assert.ok(
      res.stdout.includes(`освобождение файла не от оркестратора (${exemptCommit.short})`),
      `ожидалась причина «освобождение файла не от оркестратора (${exemptCommit.short})»:\n${res.stdout}`,
    );
    assert.ok(!res.stdout.includes('Auditor'), `в выводе не должно быть слова «Auditor»:\n${res.stdout}`);
    assert.ok(!res.stdout.includes('мутации для src/calc.mjs не требуются'), `не должно быть предупреждения об освобождении:\n${res.stdout}`);
    assert.ok(res.stdout.includes('TASK NOT DONE'), `ожидался TASK NOT DONE:\n${res.stdout}`);
  } finally {
    removeTempRepo(tmpDir);
  }
});

test('П2б: Mutation-Exempt файла от Role: tester отклоняется с причиной «освобождение файла не от оркестратора»', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    setupCycle(tmpDir, { killedCount: 0 });
    const exemptCommit = commitWithMessage(
      tmpDir,
      [],
      'chore: tester exempt attempt\n\nMutation-Exempt: src/calc.mjs — попытка тестера\nRole: tester\n',
      { allowEmpty: true },
    );

    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 1, `ожидался exit 1, получено ${res.status}:\n${res.stdout}`);
    assert.ok(res.stdout.includes('✘ Мутации [src/calc.mjs]'), `ожидалась ✘ Мутации [src/calc.mjs]:\n${res.stdout}`);
    assert.ok(res.stdout.includes('✘ Покрытие выживших мутаций'), `ожидалась ✘ Покрытие выживших мутаций:\n${res.stdout}`);
    assert.ok(
      res.stdout.includes(`освобождение файла не от оркестратора (${exemptCommit.short})`),
      `ожидалась причина «освобождение файла не от оркестратора (${exemptCommit.short})»:\n${res.stdout}`,
    );
    assert.ok(!res.stdout.includes('Auditor'), `в выводе не должно быть слова «Auditor»:\n${res.stdout}`);
    assert.ok(!res.stdout.includes('мутации для src/calc.mjs не требуются'), `не должно быть предупреждения об освобождении:\n${res.stdout}`);
    assert.ok(res.stdout.includes('TASK NOT DONE'), `ожидался TASK NOT DONE:\n${res.stdout}`);
  } finally {
    removeTempRepo(tmpDir);
  }
});

// --- П3 ---
test('П3а: Mutation-Exempt для SURVIVED мутации MUT-N от Role: orchestrator засчитывается', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    const { survivedMutId } = setupCycle(tmpDir, { killedCount: 4, includeSurvived: true });
    commitWithMessage(
      tmpDir,
      [],
      `chore: exempt ${survivedMutId}\n\nMutation-Exempt: ${survivedMutId} — эквивалентный мутант\nRole: orchestrator\n`,
      { allowEmpty: true },
    );

    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 0, `ожидался exit 0, получено ${res.status}:\n${res.stdout}\n${res.stderr}`);
    assert.ok(res.stdout.includes('✔ Мутации [src/calc.mjs]'), `ожидалась ✔ Мутации [src/calc.mjs]:\n${res.stdout}`);
    assert.ok(res.stdout.includes('✔ Покрытие выживших мутаций'), `ожидалась ✔ Покрытие выживших мутаций:\n${res.stdout}`);
    assert.ok(res.stdout.includes('TASK DONE'), `ожидался TASK DONE:\n${res.stdout}`);
  } finally {
    removeTempRepo(tmpDir);
  }
});

test('П3б: Mutation-Exempt для SURVIVED мутации MUT-N от Role: builder отклоняется', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    const { survivedMutId } = setupCycle(tmpDir, { killedCount: 4, includeSurvived: true });
    const exemptCommit = commitWithMessage(
      tmpDir,
      [],
      `chore: builder exempt ${survivedMutId}\n\nMutation-Exempt: ${survivedMutId} — попытка builder\nRole: builder\n`,
      { allowEmpty: true },
    );

    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 1, `ожидался exit 1, получено ${res.status}:\n${res.stdout}`);
    assert.ok(res.stdout.includes('✘ Покрытие выживших мутаций'), `ожидалась ✘ Покрытие выживших мутаций:\n${res.stdout}`);
    assert.ok(
      res.stdout.includes(`освобождение не от оркестратора (${exemptCommit.short})`),
      `ожидалась причина «освобождение не от оркестратора (${exemptCommit.short})»:\n${res.stdout}`,
    );
    assert.ok(!res.stdout.includes('Auditor'), `в выводе не должно быть слова «Auditor»:\n${res.stdout}`);
    assert.ok(res.stdout.includes('TASK NOT DONE'), `ожидался TASK NOT DONE:\n${res.stdout}`);
  } finally {
    removeTempRepo(tmpDir);
  }
});

test('П3в: Mutation-Exempt для SURVIVED мутации MUT-N от Role: tester отклоняется', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    const { survivedMutId } = setupCycle(tmpDir, { killedCount: 4, includeSurvived: true });
    const exemptCommit = commitWithMessage(
      tmpDir,
      [],
      `chore: tester exempt ${survivedMutId}\n\nMutation-Exempt: ${survivedMutId} — попытка tester\nRole: tester\n`,
      { allowEmpty: true },
    );

    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 1, `ожидался exit 1, получено ${res.status}:\n${res.stdout}`);
    assert.ok(res.stdout.includes('✘ Покрытие выживших мутаций'), `ожидалась ✘ Покрытие выживших мутаций:\n${res.stdout}`);
    assert.ok(
      res.stdout.includes(`освобождение не от оркестратора (${exemptCommit.short})`),
      `ожидалась причина «освобождение не от оркестратора (${exemptCommit.short})»:\n${res.stdout}`,
    );
    assert.ok(!res.stdout.includes('Auditor'), `в выводе не должно быть слова «Auditor»:\n${res.stdout}`);
    assert.ok(res.stdout.includes('TASK NOT DONE'), `ожидался TASK NOT DONE:\n${res.stdout}`);
  } finally {
    removeTempRepo(tmpDir);
  }
});

// --- П4 ---
test('П4: коммит с Role: auditor запрещён и в check_roles, и в verify_task', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    setupCycle(tmpDir, { killedCount: 4 });
    commitWithMessage(tmpDir, [], 'chore: legacy auditor commit\n\nRole: auditor\n', { allowEmpty: true });

    const cr = runCmd(process.execPath, ['scripts/check_roles.mjs', '--base', baseSha], tmpDir);
    assert.equal(cr.status, 1, `check_roles должен вернуть 1, получено ${cr.status}:\n${cr.stdout}`);
    assert.ok(cr.stdout.includes('неизвестная роль «auditor»'), `ожидался текст неизвестная роль «auditor»:\n${cr.stdout}`);
    assert.ok(cr.stdout.includes('ROLES VIOLATED'), `ожидался ROLES VIOLATED:\n${cr.stdout}`);

    const vt = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(vt.status, 1, `verify_task должен вернуть 1, получено ${vt.status}:\n${vt.stdout}`);
    assert.ok(vt.stdout.includes('✘ Роли (check_roles)'), `ожидалась ✘ Роли (check_roles):\n${vt.stdout}`);
    assert.ok(vt.stdout.includes('неизвестная роль «auditor»'), `ожидался текст неизвестная роль «auditor»:\n${vt.stdout}`);
    assert.ok(vt.stdout.includes('TASK NOT DONE'), `ожидался TASK NOT DONE:\n${vt.stdout}`);
  } finally {
    removeTempRepo(tmpDir);
  }
});

// --- П5 ---
test('П5а: полный сквозной цикл с 4 разными KILLED-мутациями завершается TASK DONE (9 ✔)', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    setupCycle(tmpDir, { killedCount: 4 });

    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 0, `ожидался exit 0, получено ${res.status}:\n${res.stdout}\n${res.stderr}`);
    const passedLines = res.stdout.split(/\r?\n/).filter((l) => l.startsWith('✔ '));
    const failedLines = res.stdout.split(/\r?\n/).filter((l) => l.startsWith('✘ '));
    assert.equal(passedLines.length, 9, `ожидалось 9 проверок со знаком ✔, получено ${passedLines.length}:\n${res.stdout}`);
    assert.equal(failedLines.length, 0, `ожидалось 0 проверок со знаком ✘:\n${res.stdout}`);
    assert.ok(res.stdout.includes('TASK DONE'), `ожидался TASK DONE:\n${res.stdout}`);
  } finally {
    removeTempRepo(tmpDir);
  }
});

test('П5б: сквозной цикл с 3 разными KILLED-мутациями завершается TASK NOT DONE', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    setupCycle(tmpDir, { killedCount: 3 });

    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 1, `ожидался exit 1, получено ${res.status}:\n${res.stdout}`);
    assert.ok(res.stdout.includes('✘ Мутации [src/calc.mjs]'), `ожидалась ✘ Мутации [src/calc.mjs]:\n${res.stdout}`);
    assert.ok(
      res.stdout.includes('недостаточно разных KILLED-мутаций') && res.stdout.includes('есть 3, нужно 4'),
      `ожидалась причина недостатка мутаций (3 из 4):\n${res.stdout}`,
    );
    assert.ok(res.stdout.includes('TASK NOT DONE'), `ожидался TASK NOT DONE:\n${res.stdout}`);
  } finally {
    removeTempRepo(tmpDir);
  }
});

// --- П6 ---
test('П6: тест изолирован (копирует скрипты проекта, не трогает artifacts/test-evidence проекта и удаляет tmpDir)', () => {
  const projectEvidenceDir = path.join(PROJECT_ROOT, 'artifacts', 'test-evidence');
  const snapshotBefore = fs.existsSync(projectEvidenceDir)
    ? fs.readdirSync(projectEvidenceDir).sort().map((name) => {
      const p = path.join(projectEvidenceDir, name);
      const st = fs.statSync(p);
      return `${name}:${st.isFile() ? st.size : 'dir'}:${st.mtimeMs}`;
    })
    : [];

  let createdTmpDir;
  const { tmpDir, baseSha } = createTempRepo();
  createdTmpDir = tmpDir;
  try {
    assert.ok(fs.existsSync(path.join(tmpDir, 'scripts', 'verify_task.mjs')));
    assert.ok(!fs.existsSync(path.join(tmpDir, 'scripts', 'tests', 'parse_output.test.mjs')));
    assert.equal(
      fs.readFileSync(path.join(tmpDir, 'scripts', 'verify_task.mjs'), 'utf8'),
      fs.readFileSync(path.join(PROJECT_ROOT, 'scripts', 'verify_task.mjs'), 'utf8'),
    );

    setupCycle(tmpDir, { killedCount: 4 });
    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 0, `ожидался exit 0:\n${res.stdout}`);
  } finally {
    removeTempRepo(tmpDir);
  }

  assert.equal(fs.existsSync(createdTmpDir), false, 'временная папка должна быть удалена после теста');

  const snapshotAfter = fs.existsSync(projectEvidenceDir)
    ? fs.readdirSync(projectEvidenceDir).sort().map((name) => {
      const p = path.join(projectEvidenceDir, name);
      const st = fs.statSync(p);
      return `${name}:${st.isFile() ? st.size : 'dir'}:${st.mtimeMs}`;
    })
    : [];
  assert.deepEqual(snapshotAfter, snapshotBefore, 'artifacts/test-evidence/ проекта не должен изменяться тестами');
});

// --- П7: пакет мутаций и мутации «по коду выхода» ---
test('П7а: 4 мутации одним пакетом засчитываются как 4 одиночные — TASK DONE', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    setupCycle(tmpDir, { killedCount: 4, asBatch: true });
    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 0, `ожидался exit 0, получено ${res.status}:\n${res.stdout}\n${res.stderr}`);
    assert.match(res.stdout, /✔ Мутации \[src\/calc\.mjs\]: MUT-001, MUT-002, MUT-003, MUT-004 \(4\/4/);
    assert.ok(res.stdout.includes('TASK DONE'), res.stdout);
  } finally {
    removeTempRepo(tmpDir);
  }
});

test('П7б: KILLED только по коду выхода не засчитывается — TASK NOT DONE, мутации названы', () => {
  const { tmpDir, baseSha } = createTempRepo();
  try {
    setupCycle(tmpDir, { killedCount: 4, exitCodeOnly: true });
    const res = runVerifyViaEvidence(tmpDir, baseSha);
    assert.equal(res.status, 1, `ожидался exit 1, получено ${res.status}:\n${res.stdout}`);
    assert.match(res.stdout, /✘ Мутации \[src\/calc\.mjs\]: .*не засчитаны \(только код выхода.*MUT-001, MUT-002, MUT-003, MUT-004/);
    assert.ok(res.stdout.includes('TASK NOT DONE'), res.stdout);
  } finally {
    removeTempRepo(tmpDir);
  }
});

test('П7в: verify.allow_exit_code_only = true разрешает засчитывать по коду выхода, с предупреждением', () => {
  const { tmpDir } = createTempRepo();
  try {
    const cfgPath = path.join(tmpDir, 'scripts/evidence.config.json');
    const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
    cfg.verify.allow_exit_code_only = true;
    fs.writeFileSync(cfgPath, JSON.stringify(cfg, null, 2), 'utf8');
    const { sha } = commitWithMessage(tmpDir, ['scripts/evidence.config.json'], 'chore: allow exit code\n\nRole: human-approved\n');
    setupCycle(tmpDir, { killedCount: 4, exitCodeOnly: true });
    const res = runVerifyViaEvidence(tmpDir, sha);
    assert.equal(res.status, 0, `ожидался exit 0, получено ${res.status}:\n${res.stdout}`);
    assert.match(res.stdout, /~ .*по коду выхода.*MUT-001/);
  } finally {
    removeTempRepo(tmpDir);
  }
});
