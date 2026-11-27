#!/usr/bin/env node
// Фаза 2 Two-Phase Commit: захват канонических свидетельств на целевом коммите H.
// Usage: node scripts/capture_evidence.mjs
// Требует чистого дерева: нет изменений в отслеживаемых файлах (кроме artifacts/test-evidence)
// и нет неотслеживаемых файлов в watch_paths. Перезаписывает artifacts/test-evidence/<SUITE>_RESULTS.md,
// пишет RUN-NNN в RUN_LOG.md и запускает count_tests --check.
// Коды выхода: 0 — всё зелёное; 1 — тесты/подсчёт не прошли; 2 — грязное дерево или ошибка конфига; 3 — идёт мутация.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { ROOT, EVIDENCE_DIR, runAndLog, git, loadConfig, parseTestOutput, activeMutation, EXIT } from './_evidence_lib.mjs';

const config = loadConfig();
const watchPaths = config.watch_paths || ['src', 'tests'];
const evidenceRel = path.relative(ROOT, EVIDENCE_DIR).replace(/\\/g, '/');

const lock = activeMutation();
if (lock && !lock.stale) {
  console.error(`[capture] идёт мутационная проверка ${lock.file} — захват запрещён`);
  process.exit(EXIT.INVALID);
}

// 1) Любые изменения отслеживаемых файлов (package.json, конфиги и т.п. тоже влияют на тесты).
const dirtyTracked = git(['status', '--porcelain', '--untracked-files=no', '--', '.', `:(exclude)${evidenceRel}`])
  .split('\n').filter(Boolean);
// 2) Новые, ещё не добавленные файлы в watch_paths: они участвуют в прогоне, но не входят в коммит.
const untracked = git(['status', '--porcelain', '--untracked-files=all', '--', ...watchPaths])
  .split('\n').filter((l) => l.startsWith('??'));

if (dirtyTracked.length || untracked.length) {
  console.error('[capture] дерево не соответствует коммиту — сначала коммит Фазы 1:\n' + [...dirtyTracked, ...untracked].join('\n'));
  process.exit(EXIT.USAGE);
}

const commit = git(['rev-parse', '--short', 'HEAD']);
const date = new Date().toISOString().slice(0, 10);
fs.mkdirSync(EVIDENCE_DIR, { recursive: true });
let worst = 0;

for (const suite of config.suites) {
  const { id, code, output } = runAndLog(suite.command, `capture ${suite.file}`, { timeoutSec: suite.timeout_sec ?? config.timeout_sec });
  worst = Math.max(worst, code);
  const parsed = parseTestOutput(output, suite);
  const header = `Дата: ${date}\n` +
    `Коммит: ${commit}  (строго хэш целевого коммита Phase 1)\n` +
    `Команда: ${suite.command}\n` +
    `Итог: ${parsed.summary} · exit ${code} · ${id}\n\n`;
  fs.writeFileSync(path.join(EVIDENCE_DIR, suite.file), header + output, 'utf8');
  console.log(`[capture] ${suite.file}: ${parsed.summary} (exit ${code}, ${id})`);
}

const c = spawnSync(process.execPath, [path.join(ROOT, 'scripts', 'count_tests.mjs'), '--check'], { cwd: ROOT, encoding: 'utf8' });
process.stdout.write(c.stdout || '');
if (c.stderr) process.stderr.write(c.stderr);
process.exit(worst || c.status || 0 ? EXIT.FAIL : EXIT.OK);
