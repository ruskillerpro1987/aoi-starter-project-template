#!/usr/bin/env node
// Гейт приёмки задачи. «Готово» решает этот скрипт по git и RUN_LOG, а не отчёт агента.
// Usage:
//   node scripts/evidence.mjs --label "verify TASK-NNN" -- "node scripts/verify_task.mjs --base <BASE>"
//   [--head <SHA>] [--solo] [--json]
//   --base  коммит непосредственно перед первым коммитом задачи
//   --solo  одиночная сессия: без проверки ролей и красного гейта, с пометкой «роли не разделены»
// Проверяет:
//   1. роли (check_roles) — кроме --solo;
//   2. КРАСНЫЙ гейт: на последнем коммите tester до первого коммита builder есть прогон полного набора тестов
//      на чистом дереве, тесты упали на проверках (failed > 0), а не на сборке/импорте;
//   3. ЗЕЛЁНЫЙ гейт: на последнем коммите с кодом (F) прогон каждого набора из evidence.config.json — exit 0,
//      0 failed, passed >= min_tests; плюс каждая команда из verify.required_commands — exit 0;
//   4. capture: <SUITE>_RESULTS.md снят на F и проходит те же условия;
//   5. мутации: на каждый изменённый файл кода есть KILLED на F, нет непокрытых SURVIVED на F (правило А1:
//      SURVIVED покрывается KILLED с теми же file/find/replace на текущем blob), и число разных KILLED-мутаций
//      (пар find/replace) с чистым baseline и текущим blob файла >= verify.min_killed_per_file
//      (исключение — трейлер "Mutation-Exempt: <путь> — <причина>" в коммите оркестратора).
//      KILLED «только по коду выхода» не засчитывается: сбой раннера выглядит так же, как пойманная мутация
//      (исключение — verify.allow_exit_code_only: true в evidence.config.json, решает человек);
//   6. целостность: sha256 файлов runs/RUN-NNN.log совпадает с записями RUN_LOG;
//   7. неизменность исторических логов runs/;
//   8. чистое дерево: нет незакоммиченных изменений отслеживаемых файлов (кроме artifacts/test-evidence/**).
// Итог засчитывается только при запуске через evidence.mjs (иначе exit 3).
// Коды выхода: 0 TASK DONE · 1 TASK NOT DONE · 2 ошибка использования · 3 запуск вне evidence.mjs.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import {
  ROOT, RUN_LOG, EVIDENCE_DIR, loadConfig, readText, parseTestOutput, sha256, globMatch, DEFAULT_VERIFY,
} from './_evidence_lib.mjs';
import { runCheckRoles } from './check_roles.mjs';

const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); return i === -1 ? undefined : argv[i + 1]; };
const usage = (m) => {
  if (m) console.error(`[verify] ${m}`);
  console.error('usage: node scripts/verify_task.mjs --base <SHA> [--head <SHA>] [--solo] [--json]');
  process.exit(2);
};
const GIT_BIN = process.platform === 'win32' && fs.existsSync('C:\\Program Files\\Git\\cmd\\git.exe')
  ? 'C:\\Program Files\\Git\\cmd\\git.exe'
  : 'git';
const gitR = (args) => spawnSync(GIT_BIN, args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
const git = (args) => { const r = gitR(args); if (r.status !== 0) usage(`git ${args.join(' ')}: ${(r.stderr || '').trim()}`); return r.stdout.trim(); };

const base = opt('--base');
const headRef = opt('--head') || 'HEAD';
const solo = argv.includes('--solo');
if (!base) usage('не задан --base');
const checkRefs = gitR(['rev-parse', `${base}^{commit}`, `${headRef}^{commit}`]);
if (checkRefs.status !== 0) {
  for (const ref of [base, headRef]) if (gitR(['rev-parse', '--verify', `${ref}^{commit}`]).status !== 0) usage(`неизвестный коммит: ${ref}`);
}
if (gitR(['merge-base', '--is-ancestor', base, headRef]).status !== 0) usage('--base не является предком --head');

const config = loadConfig();
const vcfg = { ...DEFAULT_VERIFY, ...(config.verify || {}) };
const rawMinKilled = config.verify?.min_killed_per_file;
if (rawMinKilled !== undefined && (!Number.isInteger(rawMinKilled) || rawMinKilled < 1)) {
  usage(`некорректный verify.min_killed_per_file=${JSON.stringify(rawMinKilled)}: нужно целое >= 1`);
}
const minKilledPerFile = rawMinKilled ?? 1;
const allowExitCodeOnly = config.verify?.allow_exit_code_only ?? false;
if (typeof allowExitCodeOnly !== 'boolean') {
  usage(`некорректный verify.allow_exit_code_only=${JSON.stringify(allowExitCodeOnly)}: нужно true или false`);
}
const roleTrailer = 'Role';
const checks = [];
const add = (ok, title, detail = '') => checks.push({ ok, title, detail });
const warnings = [];

// ---------- коммиты задачи ----------
const logOut = git(['log', '--reverse', '--topo-order', '--name-only', `--format=%x1e%H%x1f%s%x1f%(trailers:key=${roleTrailer},valueonly,separator=%x2C)%x1f%(trailers:key=Mutation-Exempt,valueonly,separator=%x1D)%x1f%B%x1f`, `${base}..${headRef}`]);
const commits = logOut.split('\x1e').filter((block) => block.trim()).map((block) => {
  const [sha, subject, rawRole, exemptTrailers, rawMsg, rawFiles] = block.split('\x1f');
  const cleanSha = sha.trim();
  const role = rawRole?.split(',')[0]?.trim().toLowerCase() || null;
  const files = (rawFiles || '').split('\n').map((s) => s.trim()).filter(Boolean);
  const exemptLines = exemptTrailers ? exemptTrailers.split('\x1d').map((s) => s.trim()).filter(Boolean) : [];
  return { sha: cleanSha, short: cleanSha.slice(0, 7), role, files, subject: subject?.trim() || '', rawMsg: rawMsg?.trim() || '', exemptLines };
});
if (commits.length === 0) usage('в диапазоне BASE..HEAD нет коммитов');
const isCode = (f) => !globMatch(f, vcfg.non_code);
const codeCommits = commits.filter((c) => c.files.some(isCode));
if (codeCommits.length === 0) usage('в задаче нет изменений кода или тестов — проверять нечего');
const F = codeCommits[codeCommits.length - 1];
const sameCommit = (shortSha, full) => !!shortSha && full.startsWith(shortSha);
// Коммиты после F меняют только non_code, поэтому код на них идентичен F.
const codeOfF = commits.slice(commits.indexOf(F));
const onCodeOfF = (shortSha) => codeOfF.some((c) => sameCommit(shortSha, c.sha));

// ---------- разбор RUN_LOG ----------
if (!fs.existsSync(RUN_LOG)) usage(`нет ${path.relative(ROOT, RUN_LOG)}`);
const logText = readText(RUN_LOG);
const blocks = logText.split(/^(?=### )/m).filter((b) => b.startsWith('### '));
const runs = new Map();
const muts = [];
for (const b of blocks) {
  const id = (b.match(/^### (RUN-\d+|MUT-\d+)/) || [])[1];
  if (!id) continue;
  if (id.startsWith('RUN-')) {
    const head = (b.match(/- HEAD: `([0-9a-f]+)`/) || [])[1];
    const dirty = Number((b.match(/изменённых отслеживаемых файлов: (\d+)/) || [])[1] ?? NaN);
    const untracked = Number((b.match(/неотслеживаемых в watch_paths: (\d+)/) || [])[1] ?? NaN);
    const command = (b.match(/- Команда: `(.*)`/) || [])[1] ?? '';
    const code = Number((b.match(/- Код выхода: \*\*(\d+)\*\*/) || [])[1] ?? NaN);
    const raw = b.match(/- Полный вывод: `([^`]+)` \(sha256 ([0-9a-f]+)\)/);
    const label = (b.match(/^### RUN-\d+(?: — (.*))?$/m) || [])[1] || '';
    runs.set(id, { id, head, dirty, untracked, command, code, rawFile: raw?.[1], rawSha: raw?.[2], label });
  } else if (/— итог/.test(b.split('\n')[0])) {
    const fileLine = b.match(/- Файл:\s*`([^`]+)`(?:\s*\((?:sha256:\s*([0-9a-f]+)|sha256 до\/после:\s*([0-9a-f]+))[^)]*\))?/);
    const file = fileLine?.[1];
    const fileSha = fileLine?.[2] || fileLine?.[3] || null;
    const blobMatch = b.match(/- blob:\s*`?([0-9a-f]+)`?/i);
    const blob = blobMatch ? blobMatch[1] : null;
    const mutLine = b.match(/- Мутация:\s*`([\s\S]*?)`\s*→\s*`([\s\S]*?)`/);
    const find = mutLine ? mutLine[1] : null;
    const replace = mutLine ? mutLine[2] : null;
    const exitCodeOnly = /^- Команда:.* · режим: только код выхода$/m.test(b);
    const written = (b.match(/\*\*Вердикт:\s*(\w+)/) || [])[1];
    const verdict = written === 'KILLED' && exitCodeOnly && !allowExitCodeOnly ? 'KILLED_EXIT_CODE_ONLY' : written;
    const baseline = (b.match(/baseline\s+(RUN-\d+)/) || [])[1];
    const head = (b.match(/- HEAD:\s*`([0-9a-f]+)`/) || [])[1];
    muts.push({ id, file, fileSha, blob, find, replace, verdict, baseline, head, exitCodeOnly });
  }
}

// Целостность полного вывода.
const rawCache = new Map();
const rawOf = (run) => {
  if (rawCache.has(run.id)) return rawCache.get(run.id);
  let res = { ok: false, text: '' };
  if (run.rawFile) {
    const p = path.join(ROOT, run.rawFile);
    if (fs.existsSync(p)) {
      const text = fs.readFileSync(p, 'utf8');
      res = { ok: sha256(text).startsWith(run.rawSha), text };
    }
  }
  rawCache.set(run.id, res);
  return res;
};
const clean = (r) => r.dirty === 0 && r.untracked === 0;
const norm = (s) => s.trim().replace(/\s+/g, ' ');
const runsOn = (target, cmd) => {
  const match = Array.isArray(target)
    ? (head) => target.some((c) => sameCommit(head, c.sha))
    : (head) => sameCommit(head, target.sha);
  return [...runs.values()].filter((r) => match(r.head) && norm(r.command) === norm(cmd) && clean(r));
};
const runsOnF = (cmd) => runsOn(codeOfF, cmd);
const changedFiles = [...new Set(commits.flatMap((c) => c.files))];
const isSuiteApplicable = (s) => !s.applies_to || changedFiles.some((f) => globMatch(f, s.applies_to));
const applicableSuites = config.suites.filter(isSuiteApplicable);
const suites = applicableSuites.length > 0 ? applicableSuites : config.suites;
for (const s of config.suites) {
  if (!suites.includes(s)) {
    const id = s.id || s.file;
    warnings.push(`набор ${id} не применим: файлы ${s.applies_to.join(', ')} в задаче не менялись`);
  }
}

// ---------- 1. роли ----------
if (solo) {
  warnings.push('режим --solo: роли не разделены, независимость не заявляется');
} else {
  let parsed = null;
  try {
    parsed = runCheckRoles(base, headRef, ROOT, true);
  } catch (e) {
    const cr = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'check_roles.mjs'), '--base', base, '--head', headRef, '--json'], { cwd: ROOT, encoding: 'utf8' });
    try { parsed = JSON.parse(cr.stdout); } catch { /* ниже */ }
  }
  if (!parsed) add(false, 'Роли (check_roles)', 'check_roles не выполнился');
  else {
    add(parsed.ok, 'Роли (check_roles)', parsed.ok ? `ROLES OK, ${parsed.commits.length} коммитов` : parsed.violations.join('; '));
    for (const w of parsed.warnings) warnings.push(w);
  }
}

// ---------- 2. красный гейт ----------
if (!solo) {
  const firstBuilder = commits.findIndex((c) => c.role === 'builder');
  const commitsBeforeBuilder = commits.slice(0, firstBuilder === -1 ? commits.length : firstBuilder);
  const testerCodeBefore = commitsBeforeBuilder.filter((c) => c.role === 'tester' && c.files.some(isCode));
  if (firstBuilder === -1) add(false, 'Красный гейт', 'нет ни одного коммита builder');
  else if (testerCodeBefore.length === 0) add(false, 'Красный гейт', 'нет коммита tester до первого коммита builder — тесты написаны не до реализации');
  else {
    const T = testerCodeBefore[testerCodeBefore.length - 1];
    const codeOfT = [];
    for (let i = commits.indexOf(T); i < firstBuilder; i++) {
      const c = commits[i];
      if (i > commits.indexOf(T) && c.files.some(isCode)) break;
      codeOfT.push(c);
    }
    // Тесты после T не менялись → число тестов на красном должно совпасть с зелёным на F.
    const testsChangedAfterT = commits.slice(commits.indexOf(T) + 1).some((c) => c.role === 'tester' && c.files.some(isCode));
    const LOAD_ERR = /ERR_MODULE_NOT_FOUND|Cannot find module|Cannot find package|does not provide an export named|ModuleNotFoundError|ImportError: cannot import|No module named/;
    for (const s of suites) {
      const greenTotal = (() => {
        const g = runsOnF(s.command).map((r) => rawOf(r)).filter((x) => x.ok).map((x) => parseTestOutput(x.text, s)).find((p) => p.parsed && p.failed === 0);
        return g ? g.passed : null;
      })();
      const cand = runsOn(codeOfT, s.command);
      const why = [];
      const good = cand.find((r) => {
        const raw = rawOf(r);
        if (!raw.ok) { why.push(`${r.id}: вывод изменён`); return false; }
        if (r.code === 0) { why.push(`${r.id}: зелёный`); return false; }
        const p = parseTestOutput(raw.text, s);
        if (!p.parsed || p.failed === 0 || p.errors > 0) { why.push(`${r.id}: итог не распознан или ошибки`); return false; }
        if (LOAD_ERR.test(raw.text)) { why.push(`${r.id}: упал на загрузке/импорте модуля, а не на проверках — нужен CONTRACT-STUB`); return false; }
        const total = p.passed + p.failed;
        if (!testsChangedAfterT && greenTotal !== null && total !== greenTotal) { why.push(`${r.id}: выполнено ${total} тестов, на зелёном ${greenTotal} — тесты не загрузились целиком`); return false; }
        return true;
      });
      let detail;
      if (good) detail = `${good.id} на ${good.head}: exit ${good.code}, ${parseTestOutput(rawOf(good).text, s).summary}`;
      else if (why.length) detail = `на ${T.short} нет годного красного прогона: ${why.join('; ')}`;
      else if (cand.length) detail = `на ${T.short} есть прогоны (${cand.map((r) => r.id).join(', ')}), но ни один не красный на проверках (зелёный, упал на сборке/импорте или вывод изменён)`;
      else detail = `нет прогона «${s.command}» через evidence.mjs на коммите tester ${T.short} с чистым деревом`;
      add(!!good, `Красный гейт [${s.id || s.file}]`, detail);
    }
  }
}

// ---------- 3. зелёный гейт ----------
for (const s of suites) {
  const cand = runsOnF(s.command);
  const good = cand.find((r) => {
    const raw = rawOf(r);
    if (!raw.ok || r.code !== 0) return false;
    const p = parseTestOutput(raw.text, s);
    return p.parsed && p.failed === 0 && p.errors === 0 && p.passed >= (s.min_tests ?? 1);
  });
  add(!!good, `Зелёный гейт [${s.id || s.file}]`,
    good ? `${good.id} на ${F.short}: ${parseTestOutput(rawOf(good).text, s).summary}`
      : cand.length ? `на ${F.short} прогоны ${cand.map((r) => `${r.id} (exit ${r.code})`).join(', ')} — ни одного зелёного с распознанным итогом`
        : `нет прогона «${s.command}» через evidence.mjs на последнем коммите с кодом ${F.short} с чистым деревом`);
}
const rawRequired = [...(vcfg.required_commands || []), ...(config.build_command ? (Array.isArray(config.build_command) ? config.build_command : [config.build_command]) : [])];
const required = [];
for (const item of rawRequired) {
  if (typeof item === 'string') {
    required.push(item);
  } else if (item && typeof item === 'object') {
    const { command, applies_to } = item;
    if (!applies_to || changedFiles.some((f) => globMatch(f, applies_to))) {
      required.push(command);
    } else {
      warnings.push(`обязательная команда «${command}» не применима: файлы ${applies_to.join(', ')} в задаче не менялись`);
    }
  }
}
for (const cmd of [...new Set(required)]) {
  const good = runsOnF(cmd).find((r) => r.code === 0 && rawOf(r).ok);
  add(!!good, `Обязательная команда «${cmd}»`, good ? `${good.id} на ${F.short}: exit 0` : `нет успешного прогона на ${F.short}`);
}

// ---------- 4. capture ----------
for (const s of suites) {
  const p = path.join(EVIDENCE_DIR, s.file);
  if (!fs.existsSync(p)) { add(false, `Capture [${s.file}]`, 'файл отсутствует — запусти capture_evidence.mjs на коммите с кодом'); continue; }
  const t = readText(p);
  const end = t.indexOf('\n\n');
  const head = end === -1 ? t : t.slice(0, end);
  const body = end === -1 ? '' : t.slice(end + 2);
  const commit = (head.match(/Коммит:\s*([0-9a-f]+)/) || [])[1];
  const exit = Number((head.match(/exit (\d+)/) || [])[1] ?? NaN);
  const runId = (head.match(/(RUN-\d+)/) || [])[1];
  const parsed = parseTestOutput(body, s);
  const run = runId && runs.get(runId);
  const rawOk = run && rawOf(run).ok && norm(rawOf(run).text) === norm(body);
  const ok = onCodeOfF(commit) && exit === 0 && parsed.parsed && parsed.failed === 0 && parsed.errors === 0
    && parsed.passed >= (s.min_tests ?? 1) && rawOk;
  add(ok, `Capture [${s.file}]`, ok ? `${runId} на ${F.short}: ${parsed.summary}`
    : `коммит ${commit ?? '?'} (нужен ${F.short}), exit ${Number.isNaN(exit) ? '?' : exit}, ${parsed.summary}${rawOk ? '' : ', вывод не совпадает с записью RUN'}`);
}

// ---------- 5. мутации ----------
const exempt = new Map();
const exemptMuts = new Map();
const invalidExemptMuts = new Map();
const invalidExemptFiles = new Map();
for (const c of commits) {
  const rawMsg = c.rawMsg;
  const paragraphs = rawMsg ? rawMsg.split(/\n\s*\n/) : [];
  const lastParagraph = paragraphs.length > 0 ? paragraphs[paragraphs.length - 1] : '';
  const lastParaLines = lastParagraph.split(/\r?\n/).map((s) => s.trim());
  const roleLinesInLastPara = lastParaLines.filter((l) => /^Role:\s*/i.test(l));
  const hasOrchestratorInLastPara = roleLinesInLastPara.length > 0 && roleLinesInLastPara.every((l) => /^Role:\s*orchestrator$/i.test(l));

  const lines = c.exemptLines;
  for (const l of lines) {
    const match = l.match(/^(MUT-\d+)(?:[:\s—\-]\s*(.*))?$/);
    if (match) {
      const mutId = match[1];
      const mutWhy = match[2]?.trim() || 'без причины';
      if (hasOrchestratorInLastPara) {
        exemptMuts.set(mutId, mutWhy);
      } else {
        invalidExemptMuts.set(mutId, c.short);
      }
    } else {
      const [file, ...why] = l.split(/\s+[—-]\s+/);
      const filePath = file.trim().replace(/\\/g, '/');
      const fileWhy = why.join(' — ') || 'без причины';
      if (hasOrchestratorInLastPara) {
        exempt.set(filePath, fileWhy);
      } else {
        invalidExemptFiles.set(filePath, c.short);
      }
    }
  }
}
const inRange = (shortSha) => !!shortSha && commits.some((c) => sameCommit(shortSha, c.sha));
const headBlobCache = new Map();
const getHeadBlob = (filePath) => {
  const normPath = filePath.replace(/\\/g, '/');
  if (headBlobCache.has(normPath)) return headBlobCache.get(normPath);
  const r = spawnSync(GIT_BIN, ['rev-parse', `${headRef}:${normPath}`], { cwd: ROOT, encoding: 'utf8' });
  const hash = r.status === 0 ? r.stdout.trim() : null;
  headBlobCache.set(normPath, hash);
  return hash;
};
const isCleanBaseline = (m) => !!(m.baseline && runs.get(m.baseline) && clean(runs.get(m.baseline)));
const matchesHeadBlob = (m) => {
  const headBlob = m.file ? getHeadBlob(m.file) : null;
  return !!(m.blob && headBlob && (m.blob === headBlob || headBlob.startsWith(m.blob)));
};
const findKilledCoverage = (m) => {
  const candidates = muts.filter((k) =>
    k.file === m.file &&
    k.find === m.find &&
    k.replace === m.replace &&
    k.verdict === 'KILLED'
  );
  if (candidates.length === 0) return { covered: false, reason: 'нет KILLED перезапуска' };
  const headBlob = getHeadBlob(m.file);
  const covered = candidates.some((k) => k.blob && headBlob && (k.blob === headBlob || headBlob.startsWith(k.blob)));
  if (covered) return { covered: true, reason: null };
  return {
    covered: false,
    reason: candidates.some((k) => !k.blob) ? 'нет blob (старый формат)' : 'blob не совпадает с HEAD',
  };
};

const changedSrc = [...new Set(commits.filter((c) => solo || c.role === 'builder').flatMap((c) => c.files))]
  .filter((f) => globMatch(f, vcfg.mutation_paths) && !globMatch(f, vcfg.mutation_exclude))
  .filter((f) => fs.existsSync(path.join(ROOT, f)) || gitR(['cat-file', '-e', `${F.sha}:${f}`]).status === 0);
for (const f of changedSrc) {
  if (exempt.has(f.replace(/\\/g, '/'))) {
    warnings.push(`мутации для ${f} не требуются по трейлеру Mutation-Exempt: ${exempt.get(f.replace(/\\/g, '/'))} — освобождено с одобрения человека`);
    continue;
  }
  const onF = muts.filter((m) => m.file === f && m.baseline && onCodeOfF(runs.get(m.baseline)?.head) && clean(runs.get(m.baseline)));
  const killedOnF = onF.filter((m) => m.verdict === 'KILLED' && matchesHeadBlob(m));
  const killedCurrent = muts.filter((m) => m.file === f && m.verdict === 'KILLED' && isCleanBaseline(m) && matchesHeadBlob(m));
  const distinctKilled = new Map();
  for (const m of killedCurrent) {
    const key = `${m.find ?? ''}\0${m.replace ?? ''}`;
    if (!distinctKilled.has(key)) distinctKilled.set(key, m.id);
  }
  const distinctCount = distinctKilled.size;
  const survivedOnF = onF.filter((m) => m.verdict === 'SURVIVED' && !exemptMuts.has(m.id) && !invalidExemptFiles.has(m.file?.replace(/\\/g, '/')));
  const uncoveredSurvived = survivedOnF.filter((m) => !findKilledCoverage(m).covered);
  const ok = uncoveredSurvived.length === 0 && killedOnF.length > 0 && distinctCount >= minKilledPerFile;
  let detail;
  if (ok) {
    detail = `${[...distinctKilled.values()].join(', ')} (${distinctCount}/${minKilledPerFile} разных KILLED на текущей версии, на ${F.short}: ${killedOnF.map((m) => m.id).join(', ')})`;
  } else if (uncoveredSurvived.length > 0) {
    detail = `${uncoveredSurvived.map((m) => m.id).join(', ')} SURVIVED на ${F.short} — тесты не ловят изменение`;
  } else if (killedOnF.length === 0) {
    detail = `нет KILLED на ${F.short} (${distinctCount} из ${minKilledPerFile} разных KILLED на текущей версии` +
      `${muts.some((m) => m.file === f) ? '; есть мутации на других коммитах — код менялся после них' : ''})`;
  } else {
    detail = `недостаточно разных KILLED-мутаций на текущей версии файла: есть ${distinctCount}, нужно ${minKilledPerFile}` +
      (distinctCount > 0 ? ` (${[...distinctKilled.values()].join(', ')})` : '');
  }
  const byExitCode = muts.filter((m) => m.file === f && m.exitCodeOnly && matchesHeadBlob(m)).map((m) => m.id);
  if (byExitCode.length && allowExitCodeOnly) {
    warnings.push(`мутации ${f} засчитаны по коду выхода, без числа упавших тестов (verify.allow_exit_code_only): ${byExitCode.join(', ')}`);
  } else if (byExitCode.length && !ok) {
    detail += `; не засчитаны (только код выхода, число упавших тестов неизвестно): ${byExitCode.join(', ')}`;
  }
  add(ok, `Мутации [${f}]`, detail);
}
if (changedSrc.length === 0) warnings.push('изменённых файлов кода для мутаций нет');

// Правило А1: каждая мутация со статусом SURVIVED в диапазоне BASE..HEAD должна быть
// перезапущена на текущем F и получить KILLED (или освобождена трейлером Mutation-Exempt: MUT-NNN <причина>).
const survivedInRange = muts.filter((m) => m.verdict === 'SURVIVED' && inRange(m.head || runs.get(m.baseline)?.head));
const uncovered = [];
for (const m of survivedInRange) {
  const mFile = m.file ? m.file.replace(/\\/g, '/') : null;
  if (exemptMuts.has(m.id) || (mFile && exempt.has(mFile))) continue;
  if (invalidExemptMuts.has(m.id)) {
    uncovered.push({ id: m.id, file: mFile, reason: `освобождение не от оркестратора (${invalidExemptMuts.get(m.id)})` });
    continue;
  }
  if (mFile && invalidExemptFiles.has(mFile)) {
    uncovered.push({ id: m.id, file: mFile, reason: `освобождение файла не от оркестратора (${invalidExemptFiles.get(mFile)})` });
    continue;
  }
  const cov = findKilledCoverage(m);
  if (!cov.covered) {
    uncovered.push({ id: m.id, file: mFile, reason: cov.reason });
  }
}
for (const [id, short] of invalidExemptMuts) {
  if (!exemptMuts.has(id) && !uncovered.some((u) => u.id === id)) {
    uncovered.push({ id, reason: `освобождение не от оркестратора (${short})` });
  }
}
for (const [file, short] of invalidExemptFiles) {
  if (!exempt.has(file) && !uncovered.some((u) => u.id === file || u.file === file)) {
    uncovered.push({ id: file, file, reason: `освобождение файла не от оркестратора (${short})` });
  }
}
const survivedOk = uncovered.length === 0;
let survivedDetail;
if (survivedOk) {
  survivedDetail = survivedInRange.length
    ? `все ${survivedInRange.length} SURVIVED мутаций покрыты на ${F.short} или освобождены трейлером`
    : 'нет SURVIVED мутаций в диапазоне';
} else {
  const allSameReason = uncovered.every((u) => u.reason === uncovered[0].reason);
  const ids = uncovered.map((u) => u.id);
  const shortIds = (ids.length > 1 && ids.every((id) => id.startsWith('MUT-')))
    ? 'MUT-' + ids.map((id) => id.slice(4)).join('/')
    : ids.join(', ');
  if (allSameReason) {
    survivedDetail = `непокрытые мутации со статусом SURVIVED: ${shortIds} — причина «${uncovered[0].reason}»`;
  } else {
    survivedDetail = `непокрытые мутации со статусом SURVIVED: ` + uncovered.map((u) => `${u.id} (причина «${u.reason}»)`).join(', ');
  }
}
add(survivedOk, 'Покрытие выживших мутаций', survivedDetail);

// ---------- 6. целостность ----------
const usedRuns = new Set();
for (const c of checks) for (const m of c.detail.matchAll(/RUN-\d+/g)) usedRuns.add(m[0]);
const broken = [...runs.values()].filter((r) => r.rawFile && fs.existsSync(path.join(ROOT, r.rawFile)) && !rawOf(r).ok).map((r) => r.id);
add(broken.length === 0, 'Целостность runs/*.log', broken.length ? `вывод изменён после прогона: ${broken.join(', ')}` : `проверено записей: ${runs.size}`);

// ---------- 7. неизменность исторических логов ----------
const hasRunsDiff = commits.some((c) => c.files.some((f) => f.startsWith('artifacts/test-evidence/runs/')));
const histDiff = hasRunsDiff ? git(['diff', '--name-status', '--diff-filter=MDR', base, headRef, '--', 'artifacts/test-evidence/runs/']) : '';
const histLines = histDiff.split('\n').map((l) => l.trim()).filter(Boolean);
const affectedRuns = [];
for (const line of histLines) {
  const parts = line.split(/\t+|\s+/);
  const files = parts.slice(1).filter((f) => /RUN-\d+\.log$/.test(f));
  for (const f of files) {
    affectedRuns.push(path.basename(f));
  }
}
const histOk = affectedRuns.length === 0;
const histDetail = histOk
  ? 'исторические логи в runs/ не изменялись'
  : `изменены или удалены исторические логи: ${affectedRuns.join(', ')}`;
add(histOk, 'Неизменность исторических логов', histDetail);

// ---------- 8. чистое дерево ----------
const statusOut = gitR(['status', '--porcelain', '--untracked-files=no', '--', '.', ':(exclude)artifacts/test-evidence']);
if (statusOut.status !== 0) usage(`git status: ${(statusOut.stderr || '').trim()}`);
const dirtyTracked = statusOut.stdout
  .split(/\r?\n/)
  .filter((l) => l.length > 0)
  .map((l) => l.slice(3).trim());
const cleanTreeOk = dirtyTracked.length === 0;
add(
  cleanTreeOk,
  'Чистое дерево',
  cleanTreeOk ? 'нет незакоммиченных изменений отслеживаемых файлов' : `незакоммиченные изменения отслеживаемых файлов: ${dirtyTracked.join(', ')}`
);

// ---------- итог ----------
const viaEvidence = Boolean(process.env.EVIDENCE_RUN);
const failed = checks.filter((c) => !c.ok);
const res = { done: failed.length === 0, viaEvidence, base, head: commits[commits.length - 1].short, codeCommit: F.short, solo, checks, warnings };
if (argv.includes('--json')) console.log(JSON.stringify(res, null, 2));
else {
  console.log(`Задача ${base.slice(0, 7)}..${res.head} · последний коммит с кодом ${F.short}${solo ? ' · РОЛИ НЕ РАЗДЕЛЕНЫ' : ''}`);
  for (const c of checks) console.log(`${c.ok ? '✔' : '✘'} ${c.title}: ${c.detail}`);
  for (const w of warnings) console.log(`~ ${w}`);
  if (!viaEvidence) console.log('! запуск вне evidence.mjs — результат не засчитывается');
  console.log(res.done ? (viaEvidence ? 'TASK DONE' : 'TASK DONE (не засчитано: запуск вне evidence.mjs)') : `TASK NOT DONE (${failed.length})`);
}
process.exit(!res.done ? 1 : viaEvidence ? 0 : 3);
