// Shared helpers for stack-agnostic evidence scripts.
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const ROOT = (() => {
  const r = spawnSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' });
  if (r.status !== 0) {
    console.error('[evidence] запуск вне git-репозитория');
    process.exit(2);
  }
  return r.stdout.trim();
})();

export const CONFIG_FILE = path.join(ROOT, 'scripts', 'evidence.config.json');
export const EVIDENCE_DIR = path.join(ROOT, 'artifacts', 'test-evidence');
export const RUNS_DIR = path.join(EVIDENCE_DIR, 'runs');
export const RUN_LOG = path.join(EVIDENCE_DIR, 'RUN_LOG.md');
export const MUTATION_DIR = path.join(EVIDENCE_DIR, '.mutation');
export const MUTATION_LOCK = path.join(MUTATION_DIR, 'lock.json');
const LOG_LOCK = path.join(EVIDENCE_DIR, '.log.lock');

export const EXIT = { OK: 0, FAIL: 1, USAGE: 2, INVALID: 3, TIMEOUT: 124 };

export const DEFAULT_VERIFY = {
  required_commands: [],
  non_code: ['artifacts/**', 'PROJECT_STATE.md', 'docs/**', '*.md'],
  mutation_paths: ['src/**'],
  mutation_exclude: ['*.test.*', '*.spec.*', '*.d.ts'],
};

const DEFAULT_CONFIG = {
  watch_paths: ['src', 'tests'],
  timeout_sec: 900,
  suites: [{ id: 'UNIT', file: 'UNIT_RESULTS.md', command: 'npm test', min_tests: 1 }],
};

// Битый конфиг — ошибка, а не тихий откат на значения по умолчанию.
export function loadConfig() {
  if (!fs.existsSync(CONFIG_FILE)) {
    console.warn(`[evidence] ${path.relative(ROOT, CONFIG_FILE)} не найден — используются значения по умолчанию`);
    return DEFAULT_CONFIG;
  }
  let cfg;
  try {
    cfg = JSON.parse(readText(CONFIG_FILE));
  } catch (e) {
    console.error(`[evidence] не удалось разобрать ${CONFIG_FILE}: ${e.message}`);
    process.exit(EXIT.USAGE);
  }
  if (!Array.isArray(cfg.suites) || cfg.suites.length === 0 || cfg.suites.some((s) => !s.file || !s.command)) {
    console.error('[evidence] в конфиге нужен непустой массив suites с полями file и command');
    process.exit(EXIT.USAGE);
  }
  return { ...DEFAULT_CONFIG, ...cfg };
}

export const stripAnsi = (s) => (s || '').replace(/\x1b\[[0-9;?]*[A-Za-z]/g, '');
export const sha256 = (b) => crypto.createHash('sha256').update(b).digest('hex');

export function readText(p) {
  const buf = fs.readFileSync(p);
  if (buf[0] === 0xff && buf[1] === 0xfe) return buf.slice(2).toString('utf16le');
  return buf.toString('utf8').replace(/^\uFEFF/, '');
}

export function git(args, cwd = ROOT) {
  const r = spawnSync('git', args, { cwd, encoding: 'utf8' });
  return (r.stdout || '').trim();
}

const sleep = (ms) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

// Короткая межпроцессная блокировка: защищает выдачу номеров RUN/MUT и запись в лог.
export function withLogLock(fn) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  const deadline = Date.now() + 30_000;
  for (;;) {
    try {
      const fd = fs.openSync(LOG_LOCK, 'wx');
      fs.closeSync(fd);
      break;
    } catch (e) {
      if (e.code !== 'EEXIST') throw e;
      try {
        if (Date.now() - fs.statSync(LOG_LOCK).mtimeMs > 60_000) fs.rmSync(LOG_LOCK, { force: true });
      } catch { /* lock исчез — пробуем снова */ }
      if (Date.now() > deadline) throw new Error(`не удалось получить блокировку ${LOG_LOCK}`);
      sleep(50);
    }
  }
  const cleanup = () => { try { fs.rmSync(LOG_LOCK, { force: true }); } catch {} };
  process.once('exit', cleanup);
  try {
    return fn();
  } finally {
    process.removeListener('exit', cleanup);
    cleanup();
  }
}

function maxId(prefix) {
  const text = fs.existsSync(RUN_LOG) ? readText(RUN_LOG) : '';
  const re = new RegExp(`^### ${prefix}-(\\d+)`, 'gm');
  let max = 0, m;
  while ((m = re.exec(text)) !== null) max = Math.max(max, Number(m[1]));

  if (prefix === 'RUN' && fs.existsSync(RUNS_DIR)) {
    for (const f of fs.readdirSync(RUNS_DIR)) {
      const fileMatch = f.match(/^RUN-(\d+)\.log$/);
      if (fileMatch) max = Math.max(max, Number(fileMatch[1]));
    }
  }
  return max;
}

// Номер выдаётся и сразу резервируется строкой в логе, поэтому параллельные запуски не получат дубль.
export function reserveId(prefix, label = '') {
  return withLogLock(() => {
    const id = `${prefix}-${String(maxId(prefix) + 1).padStart(3, '0')}`;
    appendLogUnlocked(`### ${id}${label ? ` — ${label}` : ''}\n`);
    return id;
  });
}

function appendLogUnlocked(block) {
  fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
  if (!fs.existsSync(RUN_LOG)) {
    fs.writeFileSync(RUN_LOG, '# RUN_LOG — журнал реальных запусков (генерируется scripts/evidence.mjs, вручную не редактировать)\n\n', 'utf8');
  }
  fs.appendFileSync(RUN_LOG, block, 'utf8');
}

export function appendLog(block) {
  withLogLock(() => appendLogUnlocked(block));
}

function pidAlive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === 'EPERM';
  }
}

// Активная мутация? Возвращает данные блокировки или null (зависшая блокировка мёртвого процесса не считается).
export function activeMutation() {
  if (!fs.existsSync(MUTATION_LOCK)) return null;
  try {
    const lock = JSON.parse(fs.readFileSync(MUTATION_LOCK, 'utf8'));
    return pidAlive(lock.pid) ? lock : { ...lock, stale: true };
  } catch {
    return { stale: true };
  }
}

// Команда оборачивается в скобки, чтобы 2>&1 применялся ко всей цепочке (a && b), а не к последней части.
export function runAndLog(command, label = '', { cwd = ROOT, timeoutSec, allowDuringMutation = false } = {}) {
  if (!allowDuringMutation) {
    const lock = activeMutation();
    if (lock && !lock.stale) {
      console.error(`[evidence] идёт мутационная проверка ${lock.file} (pid ${lock.pid}) — код временно изменён, прогон запрещён`);
      process.exit(EXIT.INVALID);
    }
  }
  const timeout = (timeoutSec ?? loadConfig().timeout_sec ?? 900) * 1000;
  const started = new Date();
  const t0 = Date.now();
  // EVIDENCE_RUN=<runId> — номер RUN, выставляемый дочернему процессу.
  const runId = `RUN-${String(maxId('RUN') + 1).padStart(3, '0')}`;
  const rawFile = path.join(RUNS_DIR, `${runId}.log`);
  if (fs.existsSync(rawFile)) {
    console.error(`[evidence] ОШИБКА: файл ${path.relative(ROOT, rawFile).replace(/\\/g, '/')} уже существует, перезапись запрещена`);
    process.exit(EXIT.FAIL);
  }
  const r = spawnSync(`(${command}) 2>&1`, {
    cwd, shell: true, encoding: 'utf8', maxBuffer: 512 * 1024 * 1024,
    timeout, killSignal: 'SIGKILL', env: { ...process.env, EVIDENCE_RUN: runId },
  });
  const timedOut = r.error?.code === 'ETIMEDOUT';
  const code = timedOut ? EXIT.TIMEOUT : r.status === null ? 1 : r.status;
  let output = stripAnsi((r.stdout || '') + (r.stderr ? `\n[stderr]\n${r.stderr}` : ''));
  if (timedOut) output += `\n[evidence] ТАЙМ-АУТ: команда прервана через ${timeout / 1000}s`;
  else if (r.error) output += `\n[spawn error] ${r.error.message}`;
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  const lines = output.split(/\r?\n/);
  const keys = lines.filter((l) => KEY_LINE.test(l)).slice(0, 60);
  const tail = lines.filter((l) => l.trim() !== '').slice(-25);
  const head = git(['rev-parse', '--short', 'HEAD'], cwd);
  // Каталог свидетельств не считается: сам журнал меняется при каждой записи.
  const evRel = path.relative(cwd, EVIDENCE_DIR).replace(/\\/g, '/');
  const dirty = git(['status', '--porcelain', '--untracked-files=no', '--', '.', `:(exclude)${evRel}`], cwd).split('\n').filter(Boolean).length;
  const watch = (loadConfig().watch_paths || ['src', 'tests']).filter((p) => fs.existsSync(path.join(cwd, p)));
  const untracked = watch.length
    ? git(['status', '--porcelain', '--untracked-files=all', '--', ...watch], cwd).split('\n').filter((l) => l.startsWith('??')).length
    : 0;

  return withLogLock(() => {
    const id = runId;
    fs.mkdirSync(RUNS_DIR, { recursive: true });
    const rawFile = path.join(RUNS_DIR, `${id}.log`);
    if (fs.existsSync(rawFile)) {
      console.error(`[evidence] ОШИБКА: файл ${path.relative(ROOT, rawFile).replace(/\\/g, '/')} уже существует, перезапись запрещена`);
      process.exit(EXIT.FAIL);
    }
    try {
      fs.writeFileSync(rawFile, output, { encoding: 'utf8', flag: 'wx' });
    } catch (e) {
      if (e.code === 'EEXIST') {
        console.error(`[evidence] ОШИБКА: файл ${path.relative(ROOT, rawFile).replace(/\\/g, '/')} уже существует, перезапись запрещена`);
        process.exit(EXIT.FAIL);
      }
      throw e;
    }
    appendLogUnlocked(
      `### ${id}${label ? ` — ${label}` : ''}\n` +
      `- Время: ${started.toISOString()} · длительность ${secs}s${timedOut ? ' · **ТАЙМ-АУТ**' : ''}\n` +
      `- HEAD: \`${head}\` · изменённых отслеживаемых файлов: ${dirty} · неотслеживаемых в watch_paths: ${untracked}\n` +
      `- Команда: \`${command.replace(/`/g, "'")}\`\n` +
      `- Код выхода: **${code}**\n` +
      `- Полный вывод: \`${path.relative(ROOT, rawFile).replace(/\\/g, '/')}\` (sha256 ${sha256(output).slice(0, 16)})\n\n` +
      '```text\n' + (keys.length ? keys.join('\n') + '\n--- tail ---\n' : '') + tail.join('\n') + '\n```\n\n'
    );
    return { id, code, output, timedOut };
  });
}

const KEY_LINE = /(test result:|^\s*Tests:?\s+\d|^\s*Test Files\s+\d|FAILED|panicked at|error(\[E\d+\])?:|AssertionError|✗|×\s|Found \d+ error|ℹ (pass|fail) \d|^# (pass|fail) \d|^=+ .* in [\d.]+s|^--- (FAIL|PASS):|^(ok|FAIL)\s+\S+|not ok\s+\d+|ТАЙМ-АУТ)/;

const lastMatch = (text, re) => {
  const g = new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g');
  let m, last = null;
  while ((m = g.exec(text)) !== null) last = m;
  return last;
};
const num = (s, w) => {
  const x = s && s.match(new RegExp(`(\\d+) ${w}`));
  return x ? Number(x[1]) : 0;
};
const result = (framework, passed, failed, ignored = 0, errors = 0) => ({
  parsed: true, framework, passed, failed, ignored, errors,
  summary: `${passed} passed, ${failed} failed` + (errors ? `, ${errors} errors` : '') + (ignored ? `, ${ignored} skipped` : ''),
});

// Разбор итога тестов. failed — упавшие проверки; errors — ошибки сбора/импорта (не равны «тест поймал дефект»).
// Если формат не распознан — parsed:false, без угадывания по случайным строкам.
export function parseTestOutput(output, suite = {}) {
  const text = stripAnsi(output);

  // 0. Явные шаблоны из конфига имеют приоритет.
  if (suite.pass_pattern || suite.fail_pattern) {
    const p = suite.pass_pattern && lastMatch(text, new RegExp(suite.pass_pattern, 'm'));
    const f = suite.fail_pattern && lastMatch(text, new RegExp(suite.fail_pattern, 'm'));
    if (p || f) return result('custom', p ? Number(p[1]) : 0, f ? Number(f[1]) : 0);
  }

  // 1. Cargo: суммируем все крейты/доктесты.
  const cargoRe = /test result: \w+\. (\d+) passed; (\d+) failed; (\d+) ignored/g;
  let cm, cargo = null;
  while ((cm = cargoRe.exec(text)) !== null) {
    cargo ??= [0, 0, 0];
    cargo[0] += Number(cm[1]); cargo[1] += Number(cm[2]); cargo[2] += Number(cm[3]);
  }
  if (cargo) return result('cargo', ...cargo);

  // 2. Jest: "Tests:       1 failed, 5 passed, 6 total"
  const jest = lastMatch(text, /^\s*Tests:\s+(.*\d+ total.*)$/m);
  if (jest) return result('jest', num(jest[1], 'passed'), num(jest[1], 'failed'), num(jest[1], 'skipped') + num(jest[1], 'todo'));

  // 3. Vitest: "      Tests  43 passed (43)"
  const vt = lastMatch(text, /^\s*Tests\s+(\d+ (?:passed|failed|skipped).*)$/m);
  if (vt) return result('vitest', num(vt[1], 'passed'), num(vt[1], 'failed'), num(vt[1], 'skipped') + num(vt[1], 'todo'));

  // 4. Pytest: последняя итоговая строка "===== 5 passed, 1 failed, 2 errors in 0.12s ====="
  const py = lastMatch(text, /^=+ (.*?) in [\d.]+s.*=+\s*$/m);
  if (py && /\d+ (passed|failed|error|skipped|deselected)/.test(py[1])) {
    return result('pytest', num(py[1], 'passed'), num(py[1], 'failed'), num(py[1], 'skipped'), num(py[1], 'errors?'));
  }

  // 5. Node.js test runner (spec-репортёр "ℹ pass 5") и TAP ("# pass 5"). Только итоговые строки, якорь на начало.
  const np = lastMatch(text, /^(?:ℹ|#) pass (\d+)\s*$/m);
  const nf = lastMatch(text, /^(?:ℹ|#) fail (\d+)\s*$/m);
  if (np || nf) {
    const ns = lastMatch(text, /^(?:ℹ|#) skipped (\d+)\s*$/m);
    const nt = lastMatch(text, /^(?:ℹ|#) todo (\d+)\s*$/m);
    return result('node', np ? Number(np[1]) : 0, nf ? Number(nf[1]) : 0, (ns ? Number(ns[1]) : 0) + (nt ? Number(nt[1]) : 0));
  }

  // 6. Go (нужен go test -v): считаем строки "--- PASS/FAIL/SKIP:" верхнего уровня.
  const goPass = (text.match(/^--- PASS: /gm) || []).length;
  const goFail = (text.match(/^--- FAIL: /gm) || []).length;
  const goSkip = (text.match(/^--- SKIP: /gm) || []).length;
  if (goPass + goFail + goSkip > 0) {
    const buildFail = /^FAIL\s+\S+\s+\[(build failed|setup failed)\]/m.test(text) ? 1 : 0;
    return result('go', goPass, goFail, goSkip, buildFail);
  }

  return { parsed: false, framework: null, passed: 0, failed: 0, ignored: 0, errors: 0,
    summary: 'не удалось распарсить итог тестов' };
}

// Кавычки для аргументов, переданных после "--" отдельными словами.
export function joinCommand(args) {
  if (args.length === 1) return args[0];
  return args.map((a) => (/^[\w@%+=:,./-]+$/.test(a) ? a : JSON.stringify(a))).join(' ');
}

// glob → RegExp: ** — любые каталоги, * — внутри сегмента, ? — один символ; шаблон без "/" действует в любом каталоге.
const globCache = new Map();
export function globMatch(file, globs = []) {
  return globs.some((glob) => {
    if (!globCache.has(glob)) {
      const g = glob.includes('/') ? glob : `**/${glob}`;
      let re = '';
      for (let i = 0; i < g.length; i++) {
        const c = g[i];
        if (c === '*' && g[i + 1] === '*') {
          if (g[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i += 1; }
        } else if (c === '*') re += '[^/]*';
        else if (c === '?') re += '[^/]';
        else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
      }
      globCache.set(glob, new RegExp(`^${re}$`));
    }
    return globCache.get(glob).test(file);
  });
}
