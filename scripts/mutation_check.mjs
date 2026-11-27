#!/usr/bin/env node
// Проверка чувствительности тестов: PASS → смысловая мутация кода → тест ПАДАЕТ НА ПРОВЕРКЕ → откат → PASS.
// Usage:
//   node scripts/mutation_check.mjs --file <исходник> (--find "<str>" | --find-file <p>) (--replace "<str>" | --replace-file <p>)
//        [--label "текст"] [--build "<команда сборки/typecheck>"] [--timeout <сек>] [--exit-code-only] -- "<тестовая команда>"
// Пример:
//   node scripts/mutation_check.mjs --file src/price.ts --find "qty > 10" --replace "qty >= 10" \
//        --label "граница скидки" -- "npm test -- price"
//
// Правила:
//   * --file — ИСХОДНЫЙ файл (не тест). --find должна встречаться в нём ровно один раз.
//   * KILLED засчитывается, только если мутант собрался (если задан --build / build_command) и
//     разбор вывода показал failed > 0 при том же числе выполненных тестов, что и в baseline.
//     Падение сборки/импорта/краш раннера — INVALID, а не KILLED.
//   * --exit-code-only: для раннеров, итог которых не распознаётся; KILLED по ненулевому коду (помечается в логе).
//   * Файл восстанавливается всегда (finally + обработчики SIGINT/SIGTERM); при аварийном обрыве — при следующем
//     запуске из artifacts/test-evidence/.mutation/, но только если файл не меняли после обрыва.
// Коды выхода: 0 KILLED · 1 SURVIVED · 3 INVALID · 2 ошибка использования.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  ROOT, runAndLog, appendLog, reserveId, sha256, parseTestOutput, loadConfig, joinCommand, git,
  MUTATION_DIR, MUTATION_LOCK, activeMutation, EXIT,
} from './_evidence_lib.mjs';

const argv = process.argv.slice(2);
const sep = argv.indexOf('--');
const usage = (msg) => {
  if (msg) console.error(`[mutation] ${msg}`);
  console.error('usage: node scripts/mutation_check.mjs --file <src> --find "<str>" --replace "<str>" [--label ".."] [--build "<cmd>"] [--timeout <сек>] [--exit-code-only] -- "<test command>"');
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
const fileArg = opt('--file');
const findFile = opt('--find-file');
const replaceFile = opt('--replace-file');
const find = opt('--find') ?? (findFile !== undefined ? fs.readFileSync(findFile, 'utf8') : undefined);
const replace = opt('--replace') ?? (replaceFile !== undefined ? fs.readFileSync(replaceFile, 'utf8') : undefined);
const label = opt('--label') || '';
const config = loadConfig();
const build = opt('--build') ?? config.build_command;
const timeoutArg = opt('--timeout');
const timeoutSec = timeoutArg ? Number(timeoutArg) : config.timeout_sec;
const exitCodeOnly = flag('--exit-code-only');
const command = joinCommand(argv.slice(sep + 1));
// Шаблоны разбора берём из набора с той же командой (если он описан в конфиге).
const suite = config.suites.find((s) => s.command === command) || {};

if (!fileArg) usage('не задан --file');
if (!find) usage('не задан --find/--find-file (или пустая строка)');
if (replace === undefined) usage('не задан --replace/--replace-file');
if (find === replace) usage('--find и --replace совпадают — это не мутация');
if (!(timeoutSec > 0)) usage('некорректный --timeout');

const file = path.resolve(ROOT, fileArg);
const rel = path.relative(ROOT, file).replace(/\\/g, '/');
if (rel.startsWith('..')) usage('файл вне репозитория');
if (!fs.existsSync(file)) usage(`файл не найден: ${fileArg}`);

const diff = spawnSync('git', ['diff', '--quiet', 'HEAD', '--', rel], { cwd: ROOT });
if (diff.status !== 0) {
  console.error(`[mutation] отказ: файл ${rel} не совпадает с HEAD (есть незакоммиченные изменения)`);
  process.exit(EXIT.USAGE);
}
const backupKey = rel.replace(/[\\/]/g, '__');
const backup = path.join(MUTATION_DIR, `${backupKey}.backup`);
const meta = path.join(MUTATION_DIR, `${backupKey}.meta.json`);
const short = (b) => sha256(b).slice(0, 12);

fs.mkdirSync(MUTATION_DIR, { recursive: true });

// --- Восстановление после аварийного обрыва прошлого запуска ---
const prevLock = activeMutation();
if (prevLock?.stale) fs.rmSync(MUTATION_LOCK, { force: true });
if (fs.existsSync(backup)) {
  const m = fs.existsSync(meta) ? JSON.parse(fs.readFileSync(meta, 'utf8')) : {};
  const current = fs.existsSync(file) ? sha256(fs.readFileSync(file)) : null;
  if (current === m.mutantSha || current === m.originalSha) {
    fs.copyFileSync(backup, file);
    fs.rmSync(backup); fs.rmSync(meta, { force: true });
    console.error(`[mutation] найден незавершённый прогон: ${rel} восстановлен из backup. Запусти заново.`);
  } else {
    console.error(`[mutation] найден незавершённый прогон, но ${rel} с тех пор изменён вручную — автоматически НЕ восстанавливаю.\n` +
      `Сравни с ${path.relative(ROOT, backup)} и удали backup вручную.`);
  }
  process.exit(EXIT.INVALID);
}

// --- Эксклюзивная блокировка: одна мутация на репозиторий, обычные прогоны на это время запрещены ---
const lock = activeMutation();
if (lock) {
  console.error(`[mutation] уже идёт мутация ${lock.file} (pid ${lock.pid})`);
  process.exit(EXIT.INVALID);
}
try {
  fs.writeFileSync(MUTATION_LOCK, JSON.stringify({ pid: process.pid, file: rel, started: new Date().toISOString() }), { flag: 'wx' });
} catch {
  console.error('[mutation] не удалось взять блокировку — параллельный запуск?');
  process.exit(EXIT.INVALID);
}
const releaseLock = () => fs.rmSync(MUTATION_LOCK, { force: true });

if (!fs.existsSync(file)) { releaseLock(); usage(`файл не найден: ${fileArg}`); }

const original = fs.readFileSync(file);
const text = original.toString('utf8');
const count = text.split(find).length - 1;
if (count !== 1) { releaseLock(); usage(`--find встречается ${count} раз (нужно ровно 1) в ${rel}`); }

// Функция-заменитель: спецпоследовательности $&, $1, $$ в --replace не интерпретируются.
const mutantText = text.replace(find, () => replace);
const restore = () => {
  if (sha256(fs.readFileSync(file)) !== sha256(original)) fs.writeFileSync(file, original);
  fs.rmSync(backup, { force: true }); fs.rmSync(meta, { force: true });
};
for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
  process.on(sig, () => { try { restore(); } finally { releaseLock(); process.exit(130); } });
}

const mutId = reserveId('MUT', `${label || rel} (начат)`);
const opts = { timeoutSec, allowDuringMutation: true };
const runs = [];
let verdict, buildRun = null, mut = null, rest = null;

try {
  const base = runAndLog(command, `${mutId} baseline`, opts);
  runs.push(`baseline ${base.id} (exit ${base.code})`);
  const baseParsed = parseTestOutput(base.output, suite);

  if (base.code !== 0) {
    verdict = 'INVALID (baseline красный — мутация не проводилась)';
  } else if (!exitCodeOnly && !baseParsed.parsed) {
    verdict = 'INVALID (итог baseline не распознан — задай pass_pattern/fail_pattern или используй --exit-code-only)';
  } else if (!exitCodeOnly && baseParsed.passed === 0) {
    verdict = 'INVALID (baseline: 0 пройденных тестов — команда ничего не проверяет)';
  } else {
    fs.copyFileSync(file, backup);
    fs.writeFileSync(meta, JSON.stringify({ originalSha: sha256(original), mutantSha: sha256(Buffer.from(mutantText, 'utf8')) }));
    try {
      fs.writeFileSync(file, mutantText, 'utf8');
      if (build) {
        buildRun = runAndLog(build, `${mutId} mutant build`, opts);
        runs.push(`build ${buildRun.id} (exit ${buildRun.code})`);
      }
      if (!buildRun || buildRun.code === 0) {
        mut = runAndLog(command, `${mutId} mutant`, opts);
        runs.push(`mutant ${mut.id} (exit ${mut.code})`);
      }
    } finally {
      restore();
    }
    const restoredOk = sha256(fs.readFileSync(file)) === sha256(original);
    rest = runAndLog(command, `${mutId} restored`, opts);
    runs.push(`restored ${rest.id} (exit ${rest.code})`);

    if (!restoredOk || rest.code !== 0) {
      verdict = 'INVALID (после отката тест не зелёный или файл не совпал)';
    } else if (buildRun && buildRun.code !== 0) {
      verdict = 'INVALID (мутант не собирается — мутация должна менять поведение, а не ломать синтаксис/типы)';
    } else if (mut.timedOut) {
      verdict = 'INVALID (тайм-аут на мутанте — проверь вручную, возможен бесконечный цикл)';
    } else if (exitCodeOnly) {
      verdict = mut.code !== 0
        ? 'KILLED (по коду выхода, без разбора итога — убедись по логу, что упал именно тест)'
        : 'SURVIVED (тест НЕ поймал мутацию)';
    } else {
      const mp = parseTestOutput(mut.output, suite);
      const total = (r) => r.passed + r.failed + r.ignored;
      if (mut.code === 0 && (!mp.parsed || mp.failed === 0)) verdict = 'SURVIVED (тест НЕ поймал мутацию)';
      else if (mp.parsed && mp.failed > 0 && mp.errors === 0 && total(mp) === total(baseParsed)) {
        verdict = `KILLED (тест поймал мутацию: ${mp.failed} из ${total(mp)} failed)`;
      } else if (mp.parsed && mp.failed > 0 && total(mp) !== total(baseParsed)) {
        // Тестов выполнилось другое число — файл тестов, скорее всего, не загрузился (синтаксис/импорт).
        verdict = `INVALID (на мутанте выполнено ${total(mp)} тестов вместо ${total(baseParsed)} — вероятно, модуль не загрузился; задай --build)`;
      }
      else verdict = `INVALID (мутант упал не на проверках: ${mp.summary}${mp.errors ? `, ${mp.errors} errors` : ''} — сборка/импорт/краш раннера)`;
    }
  }
} finally {
  restore();
  releaseLock();
}

const q = (s) => (s.length > 400 ? s.slice(0, 400) + ' …' : s).replace(/`/g, "'");
const head = git(['rev-parse', '--short', 'HEAD']);
const blob = git(['rev-parse', `HEAD:${rel}`]);
appendLog(
  `### ${mutId} — итог${label ? `: ${label}` : ''}\n` +
  `- HEAD: \`${head}\`\n` +
  `- blob: \`${blob}\`\n` +
  `- Файл: \`${rel}\` (sha256: ${sha256(original)} · sha256 до/после: ${short(original)} / ${short(fs.readFileSync(file))})\n` +
  `- Мутация: \`${q(find)}\` → \`${q(replace)}\`\n` +
  `- Команда: \`${q(command)}\`${build ? ` · сборка: \`${q(build)}\`` : ''}${exitCodeOnly ? ' · режим: только код выхода' : ''}\n` +
  `- Прогоны: ${runs.join(' · ')}\n` +
  `- **Вердикт: ${verdict}**\n\n`
);

console.log(`[mutation] ${mutId}: ${verdict}`);
process.exit(verdict.startsWith('KILLED') ? EXIT.OK : verdict.startsWith('SURVIVED') ? EXIT.FAIL : EXIT.INVALID);
