// Пакетный режим scripts/mutation_check.mjs: один прогон «до» и один «после» на весь пакет, честный подсчёт упавших тестов.
// Раннер в пробном репозитории печатает итог как Gradle (GRADLE_TESTS) и умеет «ломаться» по пометкам в коде.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const PROJECT_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function cleanEnv() {
  const env = { ...process.env };
  for (const k of ['EVIDENCE_RUN', 'GIT_DIR', 'GIT_WORK_TREE', 'GIT_INDEX_FILE', 'NODE_TEST_CONTEXT']) delete env[k];
  return env;
}
const run = (bin, args, cwd) => spawnSync(bin, args, { cwd, env: cleanEnv(), encoding: 'utf8' });
function git(repo, ...args) {
  const r = run('git', args, repo);
  assert.equal(r.status, 0, `git ${args.join(' ')}: ${r.stderr}`);
  return r.stdout;
}
const write = (repo, rel, text) => {
  fs.mkdirSync(path.dirname(path.join(repo, rel)), { recursive: true });
  fs.writeFileSync(path.join(repo, rel), text, 'utf8');
};
const read = (repo, rel) => fs.readFileSync(path.join(repo, rel), 'utf8');

const A = 'export const add = (a, b) => a + b;\nexport const big = (n) => n > 10;\n';
const B = 'export const name = (s) => s.trim();\nexport const LIMIT = 5; // не проверяется тестами\n';

// 5 проверок. Пометки в коде: CRASH — раннер падает без итога (как авария Java), FEWER — часть тестов не выполнилась,
// DIRTY — раннер портит чужой файл,
// BREAK — раннер ломает окружение (все следующие прогоны красные), HANG — раннер надолго задумывается.
const RUNNER = `import fs from 'node:fs';
fs.appendFileSync('calls.log', 'x');
const src = fs.readFileSync('src/a.mjs', 'utf8') + fs.readFileSync('src/b.mjs', 'utf8');
if (src.includes('HANG')) await new Promise((r) => setTimeout(r, 4000));
if (src.includes('CRASH')) { console.log('# A fatal error has been detected by the Java Runtime Environment'); process.exit(1); }
if (src.includes('FEWER')) { console.log('GRADLE_TESTS: 2 passed, 1 failed'); process.exit(1); }
if (src.includes('DIRTY')) fs.writeFileSync('README.md', 'испорчено');
if (src.includes('BREAK')) fs.writeFileSync('broken.flag', '1');
const a = await import('./src/a.mjs'); const b = await import('./src/b.mjs');
const checks = [a.add(2, 3) === 5, a.big(10) === false, a.big(11) === true, b.name(' x ') === 'x', !fs.existsSync('broken.flag')];
const failed = checks.filter((c) => !c).length;
console.log('GRADLE_TESTS: ' + (checks.length - failed) + ' passed, ' + failed + ' failed');
process.exit(failed ? 1 : 0);
`;

function makeRepo() {
  const repo = fs.mkdtempSync(path.join(os.tmpdir(), 'aoi-mb-'));
  git(repo, 'init', '-q');
  for (const [k, v] of [['user.name', 't'], ['user.email', 't@example.com'], ['commit.gpgsign', 'false'], ['core.autocrlf', 'false']]) git(repo, 'config', k, v);
  fs.mkdirSync(path.join(repo, 'scripts'));
  for (const f of ['_evidence_lib.mjs', 'mutation_check.mjs']) fs.copyFileSync(path.join(PROJECT_ROOT, 'scripts', f), path.join(repo, 'scripts', f));
  write(repo, 'scripts/evidence.config.json', JSON.stringify({
    watch_paths: ['src'],
    suites: [{ id: 'ANDROID', file: 'ANDROID_RESULTS.md', command: 'node runner.mjs all', pass_pattern: 'GRADLE_TESTS:\\s*(\\d+)\\s+passed', fail_pattern: 'GRADLE_TESTS:\\s*\\d+\\s+passed,\\s*(\\d+)\\s+failed' }],
  }));
  write(repo, 'src/a.mjs', A);
  write(repo, 'src/b.mjs', B);
  write(repo, 'README.md', 'описание\n');
  write(repo, 'runner.mjs', RUNNER);
  write(repo, '.gitignore', 'artifacts/\ncalls.log\nbroken.flag\nlist.json\n');
  git(repo, 'add', '.');
  git(repo, 'commit', '-q', '-m', 'seed');
  return repo;
}
const withRepo = async (fn) => {
  const repo = makeRepo();
  try { await fn(repo); } finally { fs.rmSync(repo, { recursive: true, force: true, maxRetries: 20, retryDelay: 250 }); }
};

const PART = 'node runner.mjs part'; // часть набора: команды нет в конфиге, шаблон итога — в наборе ANDROID
const batch = (repo, list, extra = []) => {
  write(repo, 'list.json', typeof list === 'string' ? list : JSON.stringify(list));
  return run(process.execPath, ['scripts/mutation_check.mjs', '--batch', 'list.json', ...extra, '--', PART], repo);
};
const calls = (repo) => (fs.existsSync(path.join(repo, 'calls.log')) ? read(repo, 'calls.log').length : 0);
const journal = (repo) => {
  const p = path.join(repo, 'artifacts/test-evidence/RUN_LOG.md');
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
};
const results = (repo) => journal(repo).split(/^(?=### )/m).filter((b) => /^### MUT-\d+ — итог/.test(b));
const verdicts = (out) => [...out.matchAll(/^\[mutation\] (MUT-\d+): (\w+)/gm)].map((m) => m[2]);
const assertRestored = (repo) => {
  assert.equal(read(repo, 'src/a.mjs'), A);
  assert.equal(read(repo, 'src/b.mjs'), B);
  assert.equal(git(repo, 'status', '--porcelain'), '', 'дерево должно быть чистым');
};
const out = (r) => `exit ${r.status}\n${r.stdout}\n${r.stderr}`;

const M = {
  minus: { file: 'src/a.mjs', find: 'a + b', replace: 'a - b', label: 'минус' },
  edge: { file: 'src/a.mjs', find: 'n > 10', replace: 'n >= 10', label: 'граница' },
  trim: { file: 'src/b.mjs', find: 's.trim()', replace: 's', label: 'без trim' },
  mul: { file: 'src/a.mjs', find: '=> a + b;', replace: '=> a * b;', label: 'умножение' },
  limit: { file: 'src/b.mjs', find: 'LIMIT = 5', replace: 'LIMIT = 6', label: 'не ловится' },
  crash: { file: 'src/b.mjs', find: 'не проверяется', replace: 'CRASH', label: 'авария' },
  fewer: { file: 'src/b.mjs', find: 'не проверяется', replace: 'FEWER', label: 'меньше тестов' },
  dirty: { file: 'src/b.mjs', find: 'не проверяется', replace: 'DIRTY', label: 'грязь' },
  broke: { file: 'src/b.mjs', find: 'не проверяется', replace: 'BREAK', label: 'окружение' },
  hang: { file: 'src/b.mjs', find: 'не проверяется', replace: 'HANG', label: 'обрыв' },
};

test('пакет: 4 мутации в двух файлах — 6 прогонов вместо 12, все KILLED с числом упавших тестов', () => withRepo((repo) => {
  const r = batch(repo, [M.minus, M.edge, M.trim, M.mul]);
  assert.equal(r.status, 0, out(r));
  assert.deepEqual(verdicts(r.stdout), ['KILLED', 'KILLED', 'KILLED', 'KILLED'], out(r));
  assert.match(r.stdout, /MUT-001: KILLED \(тест поймал мутацию: 1 из 5 failed\)/);
  assert.equal(calls(repo), 6, 'до + 4 мутанта + после');
  assert.match(r.stdout, /src\/a\.mjs: `a \+ b` → `a - b`/, 'в выводе видно, какой файл и что испорчено');
  const res = results(repo);
  assert.equal(res.length, 4);
  for (const b of res) {
    assert.match(b, /baseline RUN-001 \(exit 0\)/);
    assert.match(b, /restored RUN-006 \(exit 0\)/);
    assert.match(b, /- blob: `[0-9a-f]{40}`/);
    assert.ok(!b.includes('только код выхода'), b);
  }
  assert.match(res[2], /- Файл: `src\/b\.mjs`/);
  assertRestored(repo);
}));

test('выжившая мутация не останавливает пакет: exit 1, остальные проверены', () => withRepo((repo) => {
  const r = batch(repo, [M.minus, M.limit, M.trim]);
  assert.equal(r.status, 1, out(r));
  assert.deepEqual(verdicts(r.stdout), ['KILLED', 'SURVIVED', 'KILLED'], out(r));
  assertRestored(repo);
}));

test('авария раннера или неполный набор на мутанте — INVALID, а не KILLED; остальные засчитаны', () => withRepo((repo) => {
  const r = batch(repo, [M.minus, M.crash, M.fewer, M.trim]);
  assert.equal(r.status, 3, out(r));
  assert.deepEqual(verdicts(r.stdout), ['KILLED', 'INVALID', 'INVALID', 'KILLED'], out(r));
  assert.match(r.stdout, /выполнено 3 тестов вместо 5/);
  assertRestored(repo);
}));

test('после отката дерево не чистое — пакет останавливается, ни одна мутация не засчитана', () => withRepo((repo) => {
  const r = batch(repo, [M.minus, M.dirty, M.trim]);
  assert.equal(r.status, 3, out(r));
  assert.deepEqual(verdicts(r.stdout), ['INVALID', 'INVALID', 'INVALID'], out(r));
  assert.match(r.stdout, /README\.md/, 'назван испорченный файл');
  assert.match(r.stdout, /MUT-003: INVALID \(не запускалась/);
  assert.equal(calls(repo), 3, 'до + 2 мутанта, третий не запускался');
  assert.equal(read(repo, 'src/b.mjs'), B, 'сам мутированный файл возвращён');
}));

test('прогон «после» красный — весь пакет INVALID', () => withRepo((repo) => {
  const r = batch(repo, [M.minus, M.broke, M.trim]);
  assert.equal(r.status, 3, out(r));
  assert.deepEqual(verdicts(r.stdout), ['INVALID', 'INVALID', 'INVALID'], out(r));
  assertRestored(repo);
}));

test('прогон «до» красный — мутанты не запускаются', () => withRepo((repo) => {
  fs.writeFileSync(path.join(repo, 'broken.flag'), '1');
  const r = batch(repo, [M.minus, M.trim]);
  assert.equal(r.status, 3, out(r));
  assert.deepEqual(verdicts(r.stdout), ['INVALID', 'INVALID'], out(r));
  assert.equal(calls(repo), 1);
  assertRestored(repo);
}));

test('неверный список или ключи — отказ до первого прогона', () => withRepo((repo) => {
  const cases = [
    ['повтор', [M.minus, { ...M.minus, label: 'ещё раз' }], [], /повтор/i],
    ['строки нет в файле', [M.minus, { file: 'src/b.mjs', find: 'нет такой', replace: 'x' }], [], /встречается 0 раз/],
    ['лишнее поле', [{ ...M.minus, lable: 'опечатка' }], [], /lable/],
    ['нет replace', [{ file: 'src/a.mjs', find: 'a + b' }], [], /replace/],
    ['пустой список', [], [], /пуст/],
    ['не JSON', '[{', [], /JSON/],
    ['только код выхода', [M.minus], ['--exit-code-only'], /--exit-code-only/],
    ['вместе с --file', [M.minus], ['--file', 'src/a.mjs'], /--file/],
  ];
  for (const [name, list, extra, re] of cases) {
    const r = batch(repo, list, extra);
    assert.equal(r.status, 2, `${name}: ${out(r)}`);
    assert.match(r.stderr, re, `${name}: ${out(r)}`);
  }
  fs.appendFileSync(path.join(repo, 'README.md'), 'правка');
  const dirty = batch(repo, [M.minus]);
  assert.equal(dirty.status, 2, `грязное дерево: ${out(dirty)}`);
  assert.match(dirty.stderr, /README\.md/);
  assert.equal(calls(repo), 0, 'ни одного прогона');
  assert.equal(journal(repo), '', 'в журнал ничего не записано');
  assert.ok(!fs.existsSync(path.join(repo, 'artifacts/test-evidence/.mutation/lock.json')), 'блокировка снята');
}));

test('обрыв посреди пакета: следующий запуск возвращает файл и просит повторить', () => withRepo(async (repo) => {
  write(repo, 'list.json', JSON.stringify([M.minus, M.hang]));
  const child = spawn(process.execPath, ['scripts/mutation_check.mjs', '--batch', 'list.json', '--', PART], { cwd: repo, env: cleanEnv(), stdio: 'ignore' });
  const closed = new Promise((r) => child.once('exit', r));
  const deadline = Date.now() + 30_000;
  while (!read(repo, 'src/b.mjs').includes('HANG')) {
    assert.ok(Date.now() < deadline, 'мутант так и не появился');
    await new Promise((r) => setTimeout(r, 25));
  }
  child.kill('SIGKILL');
  await closed;
  assert.ok(read(repo, 'src/b.mjs').includes('HANG'), 'после обрыва файл остался испорченным');

  // Следующий запуск — по другому файлу: испорченный всё равно должен быть найден и возвращён.
  const r = batch(repo, [M.minus]);
  assert.equal(r.status, 3, out(r));
  assert.match(r.stderr, /src\/b\.mjs восстановлен/);
  assertRestored(repo);
  const again = batch(repo, [M.minus]);
  assert.equal(again.status, 0, out(again));
}));

test('одиночная мутация: итог части набора Gradle распознаётся без --exit-code-only', () => withRepo((repo) => {
  const r = run(process.execPath, ['scripts/mutation_check.mjs', '--file', 'src/a.mjs', '--find', 'a + b', '--replace', 'a - b', '--', PART], repo);
  assert.equal(r.status, 0, out(r));
  assert.match(r.stdout, /MUT-001: KILLED \(тест поймал мутацию: 1 из 5 failed\)/);
  assert.equal(calls(repo), 3);
  assertRestored(repo);
}));
