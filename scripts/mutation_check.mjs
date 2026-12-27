#!/usr/bin/env node
// Проверка чувствительности тестов: PASS → смысловая мутация кода → тест ПАДАЕТ НА ПРОВЕРКЕ → откат → PASS.
// Usage:
//   node scripts/mutation_check.mjs --file <исходник> (--find "<str>" | --find-file <p>) (--replace "<str>" | --replace-file <p>)
//        [--label "текст"] [--build "<команда сборки/typecheck>"] [--timeout <сек>] [--exit-code-only] -- "<тестовая команда>"
// Пример:
//   node scripts/mutation_check.mjs --file src/price.ts --find "qty > 10" --replace "qty >= 10" \
//        --label "граница скидки" -- "npm test -- price"
// Пакет (две мутации и больше): тесты «до» и «после» прогоняются один раз на весь список.
//   node scripts/mutation_check.mjs --batch artifacts/test-evidence/.mutation/1.2.json -- "<тестовая команда>"
//   Список: [{ "file": "src/price.ts", "find": "qty > 10", "replace": "qty >= 10", "label": "граница скидки" }, …]
//
// Правила:
//   * --file — ИСХОДНЫЙ файл (не тест). --find должна встречаться в нём ровно один раз.
//   * KILLED засчитывается, только если мутант собрался (если задан --build / build_command) и
//     разбор вывода показал failed > 0 при том же числе выполненных тестов, что и в baseline.
//     Падение сборки/импорта/краш раннера — INVALID, а не KILLED.
//   * Команда запускает часть набора и в конфиге её нет — итог разбирается по pass_pattern/fail_pattern наборов конфига.
//   * --exit-code-only: для раннеров, итог которых не распознаётся; KILLED по ненулевому коду (помечается в логе).
//     verify_task такие KILLED не засчитывает, пока человек не включил verify.allow_exit_code_only. С --batch не работает.
//   * После каждого отката файл сверяется по sha256, а дерево — со снимком на старте: изменённые отслеживаемые файлы
//     и новые файлы в watch_paths, по содержимому. Не совпало — пакет останавливается, и ни одна его мутация
//     не засчитывается. То же, если файлы изменил прогон «до» или «после» либо прогон «после» красный.
//   * Пакет не запускается, если на старте уже есть незакоммиченные изменения или новые файлы в watch_paths.
//   * Файл восстанавливается всегда (finally + обработчики SIGINT/SIGTERM); при аварийном обрыве — при следующем
//     запуске из artifacts/test-evidence/.mutation/, но только если файл не меняли после обрыва.
// Коды выхода: 0 все KILLED · 1 есть SURVIVED · 3 есть INVALID · 2 ошибка использования.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  ROOT, runAndLog, appendLog, reserveId, sha256, parseTestOutput, loadConfig, joinCommand, git, readText,
  MUTATION_DIR, MUTATION_LOCK, activeMutation, EXIT,
} from './_evidence_lib.mjs';

const argv = process.argv.slice(2);
const sep = argv.indexOf('--');
const usage = (msg) => {
  if (msg) console.error(`[mutation] ${msg}`);
  console.error('usage: node scripts/mutation_check.mjs --file <src> --find "<str>" --replace "<str>" [--label ".."] [--build "<cmd>"] [--timeout <сек>] [--exit-code-only] -- "<test command>"\n' +
    '       node scripts/mutation_check.mjs --batch <список.json> [--build "<cmd>"] [--timeout <сек>] -- "<test command>"');
  process.exit(EXIT.USAGE);
};
const opt = (n) => {
  const i = argv.indexOf(n);
  if (i === -1 || (sep !== -1 && i >= sep)) return undefined;
  if (i + 1 >= argv.length || (sep !== -1 && i + 1 >= sep)) usage(`у ${n} нет значения`);
  return argv[i + 1];
};
const flag = (n) => { const i = argv.indexOf(n); return i !== -1 && (sep === -1 || i < sep); };

if (sep === -1 || sep === argv.length - 1) usage('нет тестовой команды после --');
const batchArg = opt('--batch');
const config = loadConfig();
const build = opt('--build') ?? config.build_command;
const timeoutArg = opt('--timeout');
const timeoutSec = timeoutArg ? Number(timeoutArg) : config.timeout_sec;
const exitCodeOnly = flag('--exit-code-only');
const command = joinCommand(argv.slice(sep + 1));
if (!(timeoutSec > 0)) usage('некорректный --timeout');

// ---------- список мутаций: одиночная — это пакет из одной ----------
const FIELDS = ['file', 'find', 'replace', 'label'];
function readBatch(p) {
  for (const n of ['--file', '--find', '--find-file', '--replace', '--replace-file', '--label']) {
    if (flag(n)) usage(`${n} не сочетается с --batch: всё это задаётся в списке`);
  }
  if (exitCodeOnly) usage('--exit-code-only не сочетается с --batch: без числа упавших тестов сбой раннера не отличить от пойманной мутации');
  const full = path.resolve(ROOT, p);
  if (!fs.existsSync(full)) usage(`список не найден: ${p}`);
  let list;
  try { list = JSON.parse(readText(full)); } catch (e) { usage(`список ${p} — не JSON: ${e.message}`); }
  if (!Array.isArray(list) || list.length === 0) usage(`список ${p} пуст или не массив`);
  const seen = new Set();
  list.forEach((m, i) => {
    const at = `мутация №${i + 1}`;
    if (!m || typeof m !== 'object' || Array.isArray(m)) usage(`${at}: нужен объект с полями ${FIELDS.join(', ')}`);
    const extra = Object.keys(m).filter((k) => !FIELDS.includes(k));
    if (extra.length) usage(`${at}: неизвестные поля: ${extra.join(', ')}`);
    for (const k of ['file', 'find']) if (typeof m[k] !== 'string' || !m[k]) usage(`${at}: нет поля ${k}`);
    if (typeof m.replace !== 'string') usage(`${at}: нет поля replace`);
    if (m.label !== undefined && typeof m.label !== 'string') usage(`${at}: label — не строка`);
    const key = JSON.stringify([path.resolve(ROOT, m.file).toLowerCase(), m.find, m.replace]);
    if (seen.has(key)) usage(`${at}: повтор мутации из этого же списка`);
    seen.add(key);
  });
  return list.map((m) => ({ fileArg: m.file, find: m.find, replace: m.replace, label: m.label ?? '' }));
}
function readSingle() {
  const text = (name, fileName) => opt(name) ?? (opt(fileName) !== undefined ? fs.readFileSync(opt(fileName), 'utf8') : undefined);
  return [{ fileArg: opt('--file'), find: text('--find', '--find-file'), replace: text('--replace', '--replace-file'), label: opt('--label') || '' }];
}
const items = batchArg !== undefined ? readBatch(batchArg) : readSingle();
for (const it of items) {
  if (!it.fileArg) usage('не задан --file');
  if (!it.find) usage('не задан --find/--find-file (или пустая строка)');
  if (it.replace === undefined) usage('не задан --replace/--replace-file');
  if (it.find === it.replace) usage(`--find и --replace совпадают — это не мутация: ${it.fileArg}`);
  it.file = path.resolve(ROOT, it.fileArg);
  it.rel = path.relative(ROOT, it.file).replace(/\\/g, '/');
  if (it.rel.startsWith('..')) usage(`файл вне репозитория: ${it.fileArg}`);
}

const evidenceRel = path.relative(ROOT, path.dirname(MUTATION_DIR)).replace(/\\/g, '/');
const exclude = `:(exclude)${evidenceRel}`;
// Ошибка git — отказ, а не «чисто».
function gitFiles(...args) {
  const r = spawnSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`git ${args[0]}: ${(r.stderr || r.error?.message || '').trim()}`);
  return r.stdout.split('\0').filter(Boolean);
}
const changedTracked = (...paths) => gitFiles('diff', '--name-only', '--relative', '-z', 'HEAD', '--', ...paths);
// Снимок дерева: изменённые отслеживаемые файлы (кроме свидетельств) и новые файлы в watch_paths → sha256 содержимого.
function treeState() {
  const files = [
    ...changedTracked('.', exclude),
    ...gitFiles('ls-files', '--others', '--exclude-standard', '-z', '--', ...(config.watch_paths || ['src', 'tests']), exclude),
  ];
  return new Map(files.map((f) => {
    const p = path.join(ROOT, f);
    return [f, fs.statSync(p, { throwIfNoEntry: false })?.isFile() ? sha256(fs.readFileSync(p)) : 'не файл'];
  }));
}

// ---------- эксклюзивная блокировка: одна проверка на репозиторий, обычные прогоны на это время запрещены ----------
fs.mkdirSync(MUTATION_DIR, { recursive: true });
const lock = activeMutation();
if (lock && !lock.stale) {
  console.error(`[mutation] уже идёт мутация ${lock.file} (pid ${lock.pid})`);
  process.exit(EXIT.INVALID);
}
if (lock) fs.rmSync(MUTATION_LOCK, { force: true });
try {
  const what = batchArg !== undefined ? `${batchArg} (пакет из ${items.length})` : items[0].rel;
  fs.writeFileSync(MUTATION_LOCK, JSON.stringify({ pid: process.pid, file: what, started: new Date().toISOString() }), { flag: 'wx' });
} catch {
  console.error('[mutation] не удалось взять блокировку — параллельный запуск?');
  process.exit(EXIT.INVALID);
}
process.on('exit', () => fs.rmSync(MUTATION_LOCK, { force: true }));

// ---------- восстановление после аварийного обрыва прошлого запуска ----------
// Раньше проверки «файл совпадает с HEAD»: после обрыва файл испорчен и её не пройдёт.
const backupOf = (rel) => path.join(MUTATION_DIR, `${rel.replace(/[\\/]/g, '__')}.backup`);
const metaOf = (rel) => path.join(MUTATION_DIR, `${rel.replace(/[\\/]/g, '__')}.meta.json`);
const leftovers = fs.readdirSync(MUTATION_DIR).filter((n) => n.endsWith('.backup'));
for (const name of leftovers) {
  const backup = path.join(MUTATION_DIR, name);
  const meta = backup.replace(/\.backup$/, '.meta.json');
  const m = fs.existsSync(meta) ? JSON.parse(fs.readFileSync(meta, 'utf8')) : {};
  const rel = m.file ?? items.find((it) => backupOf(it.rel) === backup)?.rel;
  const file = rel && path.join(ROOT, rel);
  const current = file && fs.existsSync(file) ? sha256(fs.readFileSync(file)) : null;
  if (current !== null && (current === m.mutantSha || current === m.originalSha)) {
    fs.copyFileSync(backup, file);
    fs.rmSync(backup); fs.rmSync(meta, { force: true });
    console.error(`[mutation] найден незавершённый прогон: ${rel} восстановлен из backup. Запусти заново.`);
  } else {
    console.error(`[mutation] найден незавершённый прогон, но ${rel ?? 'его файл'} с тех пор изменён вручную или не найден — автоматически НЕ восстанавливаю.\n` +
      `Сравни с ${path.relative(ROOT, backup)} и удали backup вручную.`);
  }
}
if (leftovers.length) process.exit(EXIT.INVALID);

// ---------- проверка файлов до первого прогона ----------
if (batchArg !== undefined) {
  const dirty = [...treeState().keys()];
  if (dirty.length) {
    console.error(`[mutation] отказ: есть незакоммиченные изменения или новые файлы: ${dirty.join(', ')}`);
    process.exit(EXIT.USAGE);
  }
}
for (const it of items) {
  if (!fs.existsSync(it.file)) usage(`файл не найден: ${it.fileArg}`);
  if (changedTracked(it.rel).length) {
    console.error(`[mutation] отказ: файл ${it.rel} не совпадает с HEAD (есть незакоммиченные изменения)`);
    process.exit(EXIT.USAGE);
  }
  it.original = fs.readFileSync(it.file);
  const text = it.original.toString('utf8');
  const count = text.split(it.find).length - 1;
  if (count !== 1) usage(`--find встречается ${count} раз (нужно ровно 1) в ${it.rel}: ${it.find}`);
  // Функция-заменитель: спецпоследовательности $&, $1, $$ в --replace не интерпретируются.
  it.mutant = Buffer.from(text.replace(it.find, () => it.replace), 'utf8');
}
const treeBefore = treeState();
// Файлы, у которых с начала работы изменилось содержимое (появились, исчезли, правились ещё раз).
function changedSinceStart() {
  const now = treeState();
  return [...new Set([...treeBefore.keys(), ...now.keys()])].filter((f) => treeBefore.get(f) !== now.get(f));
}

// ---------- порча и откат ----------
let current = null;
const matches = (it) => sha256(fs.readFileSync(it.file)) === sha256(it.original);
function damage(it) {
  current = it;
  fs.copyFileSync(it.file, backupOf(it.rel));
  fs.writeFileSync(metaOf(it.rel), JSON.stringify({ file: it.rel, originalSha: sha256(it.original), mutantSha: sha256(it.mutant) }));
  fs.writeFileSync(it.file, it.mutant);
}
// Копия удаляется, только когда файл точно вернулся: иначе её подхватит следующий запуск.
function restore(it) {
  if (!matches(it)) fs.writeFileSync(it.file, it.original);
  if (!matches(it)) throw new Error('содержимое не совпало с исходным');
  fs.rmSync(backupOf(it.rel), { force: true }); fs.rmSync(metaOf(it.rel), { force: true });
  current = null;
}
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(sig, () => { try { if (current) restore(current); } finally { process.exit(130); } });
}

// ---------- прогоны ----------
const opts = { timeoutSec, allowDuringMutation: true };
const total = (r) => r.passed + r.failed + r.ignored;
// Команда из конфига → её шаблоны. Иначе стандартный разбор, а если он не узнал итог — шаблоны наборов конфига.
function suiteFor(output) {
  const exact = config.suites.find((s) => s.command === command);
  if (exact || parseTestOutput(output).parsed) return exact || {};
  return config.suites.find((s) => (s.pass_pattern || s.fail_pattern) && parseTestOutput(output, s).parsed) || {};
}
function judge(mut, buildRun, baseParsed, suite) {
  if (buildRun && buildRun.code !== 0) return 'INVALID (мутант не собирается — мутация должна менять поведение, а не ломать синтаксис/типы)';
  if (mut.timedOut) return 'INVALID (тайм-аут на мутанте — проверь вручную, возможен бесконечный цикл)';
  if (exitCodeOnly) {
    return mut.code !== 0
      ? 'KILLED (по коду выхода, без разбора итога — убедись по логу, что упал именно тест)'
      : 'SURVIVED (тест НЕ поймал мутацию)';
  }
  const mp = parseTestOutput(mut.output, suite);
  if (mut.code === 0 && (!mp.parsed || mp.failed === 0)) return 'SURVIVED (тест НЕ поймал мутацию)';
  if (mp.parsed && mp.failed > 0 && mp.errors === 0 && total(mp) === total(baseParsed)) {
    return `KILLED (тест поймал мутацию: ${mp.failed} из ${total(mp)} failed)`;
  }
  if (mp.parsed && mp.failed > 0 && total(mp) !== total(baseParsed)) {
    // Тестов выполнилось другое число — файл тестов, скорее всего, не загрузился (синтаксис/импорт).
    return `INVALID (на мутанте выполнено ${total(mp)} тестов вместо ${total(baseParsed)} — вероятно, модуль не загрузился; задай --build)`;
  }
  return `INVALID (мутант упал не на проверках: ${mp.summary}${mp.errors ? `, ${mp.errors} errors` : ''} — сборка/импорт/краш раннера)`;
}

for (const it of items) { it.id = reserveId('MUT', `${it.label || it.rel} (начат)`); it.runs = []; it.verdict = null; }
const tag = items.length > 1 ? `${items[0].id}…${items[items.length - 1].id}` : items[0].id;
let stop = null; // причина, по которой ни одну мутацию нельзя засчитать

const base = runAndLog(command, `${tag} baseline`, opts);
const suite = suiteFor(base.output);
const baseParsed = parseTestOutput(base.output, suite);
if (base.code !== 0) stop = 'baseline красный — мутация не проводилась';
else if (!exitCodeOnly && !baseParsed.parsed) stop = 'итог baseline не распознан — задай pass_pattern/fail_pattern или используй --exit-code-only';
else if (!exitCodeOnly && baseParsed.passed === 0) stop = 'baseline: 0 пройденных тестов — команда ничего не проверяет';
else {
  const changed = changedSinceStart();
  if (changed.length) stop = `во время прогона «до» изменились файлы проекта: ${changed.join(', ')} — если их пишут сами тесты, убери их в .gitignore`;
}
const baseOk = !stop;

for (const [i, it] of items.entries()) {
  if (stop) break;
  let buildRun = null, mut = null, notRestored = null;
  const t0 = Date.now();
  damage(it);
  try {
    if (build) {
      buildRun = runAndLog(build, `${it.id} mutant build`, opts);
      it.runs.push(`build ${buildRun.id} (exit ${buildRun.code})`);
    }
    if (!buildRun || buildRun.code === 0) {
      mut = runAndLog(command, `${it.id} mutant`, opts);
      it.runs.push(`mutant ${mut.id} (exit ${mut.code})`);
    }
  } finally {
    try { restore(it); } catch (e) { notRestored = e.message; }
  }
  it.verdict = judge(mut, buildRun, baseParsed, suite);
  const spoiled = notRestored ? [`${it.rel} (${notRestored})`] : changedSinceStart();
  if (spoiled.length) stop = `после отката ${it.id} код не вернулся к исходному: ${spoiled.join(', ')}`;
  else if (items.length > 1) {
    const word = it.verdict.startsWith('KILLED') ? 'поймана' : it.verdict.startsWith('SURVIVED') ? 'НЕ поймана' : 'недействительна';
    console.log(`  ${i + 1}/${items.length} ${it.id}: ${word}, ${Math.round((Date.now() - t0) / 1000)} с (итог — после прогона «после»)`);
  }
}

let rest = null;
if (!stop) {
  rest = runAndLog(command, `${tag} restored`, opts);
  const changed = changedSinceStart();
  if (rest.code !== 0) stop = `после отката тесты не зелёные: ${rest.id}`;
  else if (changed.length) stop = `во время прогона «после» изменились файлы проекта: ${changed.join(', ')}`;
}

// ---------- журнал ----------
const q = (s) => (s.length > 400 ? s.slice(0, 400) + ' …' : s).replace(/`/g, "'");
const short = (b) => sha256(b).slice(0, 12);
const head = git(['rev-parse', '--short', 'HEAD']);
for (const it of items) {
  if (stop) it.verdict = baseOk && !it.runs.length ? `INVALID (не запускалась: ${stop})` : `INVALID (${stop})`;
  const runs = [`baseline ${base.id} (exit ${base.code})`, ...it.runs, ...(rest ? [`restored ${rest.id} (exit ${rest.code})`] : [])];
  appendLog(
    `### ${it.id} — итог${it.label ? `: ${it.label}` : ''}\n` +
    `- HEAD: \`${head}\`\n` +
    `- blob: \`${git(['rev-parse', `HEAD:${it.rel}`])}\`\n` +
    `- Файл: \`${it.rel}\` (sha256: ${sha256(it.original)} · sha256 до/после: ${short(it.original)} / ${short(fs.readFileSync(it.file))})\n` +
    `- Мутация: \`${q(it.find)}\` → \`${q(it.replace)}\`\n` +
    `- Команда: \`${q(command)}\`${build ? ` · сборка: \`${q(build)}\`` : ''}${exitCodeOnly ? ' · режим: только код выхода' : ''}\n` +
    `- Прогоны: ${runs.join(' · ')}${items.length > 1 ? ` · пакет ${tag}` : ''}\n` +
    `- **Вердикт: ${it.verdict}**\n\n`
  );
  console.log(`[mutation] ${it.id}: ${it.verdict}`);
  if (batchArg !== undefined) console.log(`  ${it.rel}: \`${q(it.find)}\` → \`${q(it.replace)}\``);
}
const count = (v) => items.filter((it) => it.verdict.startsWith(v)).length;
if (batchArg !== undefined) console.log(`Пакет: мутаций ${items.length} · KILLED ${count('KILLED')} · SURVIVED ${count('SURVIVED')} · INVALID ${count('INVALID')}`);
process.exit(count('SURVIVED') ? EXIT.FAIL : count('INVALID') ? EXIT.INVALID : EXIT.OK);
