#!/usr/bin/env node
// Usage:
//   node scripts/evidence.mjs --reset                                  # новый RUN_LOG (старый архивируется, нумерация RUN сохраняется по runs/)
//   node scripts/evidence.mjs [--label "текст"] [--timeout <сек>] -- "<команда>"
// Пример: node scripts/evidence.mjs --label "peer-audit-run" -- "npm test"
// Коды выхода: код команды как есть; 124 — тайм-аут; 2 — ошибка использования; 3 — идёт мутационная проверка.
import fs from 'node:fs';
import path from 'node:path';
import { RUN_LOG, EVIDENCE_DIR, runAndLog, appendLog, git, joinCommand, loadConfig, EXIT } from './_evidence_lib.mjs';

const argv = process.argv.slice(2);
const usage = () => {
  console.error('usage: node scripts/evidence.mjs [--label "..."] [--timeout <сек>] -- "<command>"\n       node scripts/evidence.mjs --reset');
  process.exit(EXIT.USAGE);
};

if (argv[0] === '--reset') {
  if (fs.existsSync(RUN_LOG)) {
    const archived = path.join(EVIDENCE_DIR, `RUN_LOG.${new Date().toISOString().replace(/[:.]/g, '-')}.md`);
    fs.renameSync(RUN_LOG, archived);
    console.log(`прежний RUN_LOG сохранён: ${archived}`);
  }
  appendLog(`> Сессия начата ${new Date().toISOString()}, HEAD \`${git(['rev-parse', '--short', 'HEAD'])}\`\n\n`);
  console.log(`RUN_LOG reset: ${RUN_LOG} (нумерация RUN продолжится с учётом существующих логов в runs/)`);
  process.exit(EXIT.OK);
}

const sep = argv.indexOf('--');
if (sep === -1 || sep === argv.length - 1) usage();
const opt = (n) => {
  const i = argv.indexOf(n);
  if (i === -1 || i >= sep) return undefined;
  const v = argv[i + 1];
  if (v === undefined || i + 1 >= sep) usage();
  return v;
};
const label = opt('--label') || '';
const timeoutArg = opt('--timeout');
if (timeoutArg !== undefined && !(Number(timeoutArg) > 0)) usage();

const command = joinCommand(argv.slice(sep + 1));
const timeoutSec = timeoutArg ? Number(timeoutArg) : loadConfig().timeout_sec;
const { id, code, output } = runAndLog(command, label, { timeoutSec });
process.stdout.write(output);
console.log(`\n[evidence] ${id} exit=${code} → artifacts/test-evidence/RUN_LOG.md`);
process.exit(code);
