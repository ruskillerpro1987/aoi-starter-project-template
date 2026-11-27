#!/usr/bin/env node
// Проверка разделения ролей по истории git: кто что имел право менять.
// Usage: node scripts/check_roles.mjs --base <SHA> [--head <SHA>] [--json]
// Правила — в scripts/roles.config.json. Каждый коммит в BASE..HEAD обязан иметь трейлер "Role: <роль>"
// (git commit -m "..." --trailer "Role: builder") и менять только разрешённые этой роли файлы.
// Дополнительно: защищённые ключи JSON (напр. scripts.test в package.json) меняют только их владельцы;
// на HEAD по путям из require_marker_in не должно остаться маркеров CONTRACT-STUB; удаление проверок в тестах после
// появления реализации — предупреждение для аудитора.
// Коды выхода: 0 — нарушений нет · 1 — есть нарушения · 2 — ошибка использования/конфига.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const argv = process.argv.slice(2);
const opt = (n) => { const i = argv.indexOf(n); return i === -1 ? undefined : argv[i + 1]; };
const usage = (m) => { if (m) console.error(`[roles] ${m}`); console.error('usage: node scripts/check_roles.mjs --base <SHA> [--head <SHA>] [--json]'); process.exit(2); };

const GIT_BIN = process.platform === 'win32' && fs.existsSync('C:\\Program Files\\Git\\cmd\\git.exe')
  ? 'C:\\Program Files\\Git\\cmd\\git.exe'
  : 'git';

const gitRaw = (args) => {
  const r = spawnSync(GIT_BIN, args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  return { ok: r.status === 0, out: r.stdout || '', err: r.stderr || '' };
};
const git = (args) => { const r = gitRaw(args); if (!r.ok) usage(`git ${args.join(' ')}: ${r.err.trim()}`); return r.out; };

const rootR = fs.existsSync(path.join(process.cwd(), '.git'))
  ? { ok: true, out: process.cwd(), err: '' }
  : gitRaw(['rev-parse', '--show-toplevel']);
if (!rootR.ok) usage('запуск вне git-репозитория');
const ROOT = rootR.out.trim();
process.chdir(ROOT);

// glob → RegExp: ** — любые каталоги, * — внутри одного сегмента, ? — один символ. Шаблон без "/" ищется в любом каталоге.
const globCache = new Map();
function globRe(glob) {
  if (globCache.has(glob)) return globCache.get(glob);
  let g = glob.includes('/') ? glob : `**/${glob}`;
  let re = '';
  for (let i = 0; i < g.length; i++) {
    const c = g[i];
    if (c === '*' && g[i + 1] === '*') {
      if (g[i + 2] === '/') { re += '(?:.*/)?'; i += 2; } else { re += '.*'; i += 1; }
    } else if (c === '*') re += '[^/]*';
    else if (c === '?') re += '[^/]';
    else re += c.replace(/[.+^${}()|[\]\\]/g, '\\$&');
  }
  const r = new RegExp(`^${re}$`);
  globCache.set(glob, r);
  return r;
}
const matchAny = (file, globs = []) => globs.some((g) => globRe(g).test(file));

const getKey = (obj, key) => key.split('.').reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), obj);
const readJsonAt = (sha, file) => {
  const r = gitRaw(['show', `${sha}:${file}`]);
  if (!r.ok) return undefined;
  try { return JSON.parse(r.out.replace(/^\uFEFF/, '')); } catch { return null; }
};

export function runCheckRoles(base, head = 'HEAD', rootDir = ROOT, skipRefCheck = false) {
  if (!skipRefCheck) {
    const checkRefs = gitRaw(['rev-parse', `${base}^{commit}`, `${head}^{commit}`]);
    if (!checkRefs.ok) {
      for (const ref of [base, head]) if (!gitRaw(['rev-parse', '--verify', `${ref}^{commit}`]).ok) usage(`неизвестный коммит: ${ref}`);
    }
  }

  const cfgPath = path.join(rootDir, 'scripts', 'roles.config.json');
  let cfg;
  try { cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8').replace(/^\uFEFF/, '')); }
  catch (e) { usage(`не удалось прочитать ${cfgPath}: ${e.message}`); }
  if (!cfg.roles || typeof cfg.roles !== 'object') usage('в конфиге нет roles');
  const trailer = cfg.trailer || 'Role';
  const marker = cfg.stub_marker || 'CONTRACT-STUB';

  const logOut = git(['log', '--reverse', '--topo-order', '--name-status', `--format=%x1e%H%x1f%s%x1f%P%x1f%(trailers:key=${trailer},valueonly,separator=%x2C)%x1f`, `${base}..${head}`]);
  const commitBlocks = logOut.split('\x1e').filter((b) => b.trim());
  const violations = [];
  const warnings = [];
  const perCommit = [];
  let builderSeen = false;

  for (const block of commitBlocks) {
    const [shaTrim, subjectTrim, parentsTrim, rawRoles, rawChanges] = block.split('\x1f');
    const sha = shaTrim.trim();
    const short = sha.slice(0, 7);
    const subject = (subjectTrim || '').trim();
    const parents = (parentsTrim || '').trim().split(' ').filter(Boolean);
    const roles = (rawRoles || '').trim().split(',').map((s) => s.trim().toLowerCase()).filter(Boolean);
    const v = (msg) => violations.push(`${short} «${subject}»: ${msg}`);

    if (parents.length > 1) { v('merge-коммит в проверяемом диапазоне — роли проверяются по линейной истории (rebase/squash)'); continue; }
    if (roles.length === 0) { v(`нет трейлера «${trailer}: <роль>»`); continue; }
    if (new Set(roles).size > 1) { v(`несколько ролей в одном коммите: ${roles.join(', ')}`); continue; }
    const role = roles[0];
    const rc = cfg.roles[role];
    if (!rc) { v(`неизвестная роль «${role}»`); continue; }

    const changes = (rawChanges || '').split('\n').map((l) => l.trim()).filter(Boolean)
      .map((l) => { const p = l.split('\t'); return { status: p[0], file: p[p.length - 1], from: p.length > 2 ? p[1] : null }; });
    perCommit.push({ sha: short, role, subject, files: changes.length });

    for (const { status, file, from } of changes) {
      for (const f of from ? [from, file] : [file]) {
        if (matchAny(f, cfg.always_allow)) continue;
        if (matchAny(f, rc.deny)) v(`роль ${role} не может менять ${f} (запрещено)`);
        else if (!matchAny(f, rc.allow)) v(`роль ${role} не может менять ${f} (вне разрешённых путей)`);
      }
      // Оркестратор кладёт в src только заготовки интерфейса с маркером.
      if (rc.require_marker_in && matchAny(file, rc.require_marker_in) && status[0] !== 'D') {
        const content = gitRaw(['show', `${sha}:${file}`]).out;
        if (!content.includes(marker)) v(`роль ${role}: ${file} без маркера ${marker} — оркестратор пишет только заготовки интерфейса`);
      }
    }

    // Защищённые ключи JSON (подмена "test": "exit 0" и т.п.).
    for (const [file, rule] of Object.entries(cfg.protected_json_keys || {})) {
      if (!changes.some((c) => c.file === file)) continue;
      if ((rule.owners || []).includes(role)) continue;
      const before = parents[0] ? readJsonAt(parents[0], file) : undefined;
      const after = readJsonAt(sha, file);
      for (const key of rule.keys || []) {
        if (JSON.stringify(getKey(before, key)) !== JSON.stringify(getKey(after, key))) {
          v(`роль ${role} изменила защищённый ключ ${file} → ${key} (владельцы: ${rule.owners.join(', ')})`);
        }
      }
    }

    // Удаление проверок в тестах после появления реализации — сигнал возможного ослабления.
    if (role === 'tester' && builderSeen) {
      const testFiles = changes.filter((c) => matchAny(c.file, cfg.roles.tester.allow) && !/package(-lock)?\.json$/.test(c.file)).map((c) => c.file);
      if (testFiles.length) {
        const diff = git(['show', '--format=', '--unified=0', sha, '--', ...testFiles]);
        const removed = diff.split('\n').filter((l) => l.startsWith('-') && !l.startsWith('---') && /\b(assert\w*|expect|should|toBe|toEqual|assert_eq!|require\.)/.test(l)).length;
        if (removed) warnings.push(`${short} «${subject}»: tester удалил/изменил ${removed} строк с проверками после реализации — аудитор обязан проверить «было → стало → почему»`);
      }
    }
    if (role === 'builder') builderSeen = true;
  }

  // На HEAD не должно остаться заготовок оркестратора (по всем путям require_marker_in всех ролей).
  const markerGlobs = [...new Set(Object.values(cfg.roles).flatMap((rc) => rc.require_marker_in || []))];
  const ACCEPTANCE_SCRIPTS = new Set([
    'scripts/check_roles.mjs',
    'scripts/verify_task.mjs',
    'scripts/roles.config.json',
    'scripts/evidence.config.json',
    'scripts/evidence.mjs',
    'scripts/capture_evidence.mjs',
    'scripts/count_tests.mjs',
    'scripts/mutation_check.mjs',
    'scripts/require_evidence.mjs',
    'scripts/fixture_sidecars.mjs',
    'scripts/_evidence_lib.mjs',
  ]);
  if (markerGlobs.length > 0) {
    const stubHits = gitRaw(['grep', '-n', '-F', marker, head]).out.split('\n').filter(Boolean);
    const headPrefix = `${head}:`;
    for (const h of stubHits) {
      const rest = h.startsWith(headPrefix) ? h.slice(headPrefix.length) : h;
      const colonIdx = rest.indexOf(':');
      const file = colonIdx === -1 ? rest : rest.slice(0, colonIdx);
      if (ACCEPTANCE_SCRIPTS.has(file)) continue;
      if (matchAny(file, markerGlobs)) {
        violations.push(`HEAD: осталась заготовка ${marker}: ${rest}`);
      }
    }
  }

  return { ok: violations.length === 0, base, head, commits: perCommit, violations, warnings, commitBlocksCount: commitBlocks.length };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) {
  const base = opt('--base');
  const head = opt('--head') || 'HEAD';
  if (!base) usage('не задан --base');
  const res = runCheckRoles(base, head, ROOT);
  if (argv.includes('--json')) console.log(JSON.stringify(res, null, 2));
  else {
    for (const c of res.commits) console.log(`${c.sha} [${c.role.padEnd(12)}] ${c.subject} (${c.files} файлов)`);
    for (const w of res.warnings) console.log(`~ ${w}`);
    for (const x of res.violations) console.log(`! ${x}`);
    console.log(res.ok ? `ROLES OK (${res.commitBlocksCount} коммитов)` : `ROLES VIOLATED (${res.violations.length})`);
  }
  process.exit(res.ok ? 0 : 1);
}
