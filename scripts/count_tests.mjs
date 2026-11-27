#!/usr/bin/env node
// Единственный допустимый способ посчитать тесты.
// Usage: node scripts/count_tests.mjs [--json] [--check]
//   --check  дополнительно требует, чтобы свидетельства были сняты на текущем HEAD.
// COUNT OK только если по каждому набору: файл есть, шапка полная, exit 0, итог распознан,
// failed = 0, errors = 0, passed >= min_tests (по умолчанию 1), числа в шапке совпадают с выводом.
import fs from 'node:fs';
import path from 'node:path';
import { EVIDENCE_DIR, readText, stripAnsi, loadConfig, parseTestOutput, git } from './_evidence_lib.mjs';

const config = loadConfig();
const strict = process.argv.includes('--check');
const head = git(['rev-parse', '--short', 'HEAD']);
const res = { ok: true, head, problems: [], warnings: [], suites: {} };
const fail = (msg) => { res.ok = false; res.problems.push(msg); };

for (const suite of config.suites) {
  const p = path.join(EVIDENCE_DIR, suite.file);
  if (!fs.existsSync(p)) {
    fail(`${suite.file}: файл отсутствует`);
    continue;
  }
  const t = stripAnsi(readText(p));
  if (/NativeCommandError|CategoryInfo/.test(t)) {
    res.warnings.push(`${suite.file}: в выводе есть NativeCommandError/CategoryInfo — захват мог быть испорчен, проверь глазами`);
  }
  const headerEnd = t.indexOf('\n\n');
  const headText = headerEnd !== -1 ? t.slice(0, headerEnd) : t.split(/\r?\n/).slice(0, 8).join('\n');
  const body = headerEnd !== -1 ? t.slice(headerEnd + 2) : t;
  for (const k of ['Дата:', 'Коммит:', 'Команда:', 'Итог:']) {
    if (!headText.includes(k)) fail(`${suite.file}: в шапке нет «${k}»`);
  }

  const parsed = parseTestOutput(body, suite);
  const headerLine = (headText.match(/Итог:.*$/m) || [''])[0];
  const exitMatch = headerLine.match(/exit (\d+)/);
  const exitCode = exitMatch ? Number(exitMatch[1]) : null;
  const commitMatch = headText.match(/Коммит:\s*([0-9a-f]+)/);
  const minTests = suite.min_tests ?? 1;

  res.suites[suite.id || suite.file] = {
    file: suite.file, framework: parsed.framework, parsed: parsed.parsed,
    passed: parsed.passed, failed: parsed.failed, errors: parsed.errors, ignored: parsed.ignored,
    exit: exitCode, commit: commitMatch?.[1] ?? null, summary: parsed.summary,
  };

  if (exitCode === null) fail(`${suite.file}: в шапке нет кода выхода («exit N»)`);
  else if (exitCode !== 0) fail(`${suite.file}: команда завершилась с кодом ${exitCode}`);
  if (!parsed.parsed) fail(`${suite.file}: итог тестов не распознан — задай pass_pattern/fail_pattern в конфиге`);
  if (parsed.failed > 0) fail(`${suite.file}: упало тестов: ${parsed.failed}`);
  if (parsed.errors > 0) fail(`${suite.file}: ошибок сбора/сборки: ${parsed.errors}`);
  if (parsed.parsed && parsed.passed < minTests) fail(`${suite.file}: прошло ${parsed.passed} тестов, нужно не меньше ${minTests}`);

  const hPass = headerLine.match(/(\d+)\s+passed/);
  if (hPass && Number(hPass[1]) !== parsed.passed) fail(`${suite.file}: в шапке «${hPass[1]} passed», а по выводу ${parsed.passed}`);
  const hFail = headerLine.match(/(\d+)\s+failed/);
  if (hFail && Number(hFail[1]) !== parsed.failed) fail(`${suite.file}: в шапке «${hFail[1]} failed», а по выводу ${parsed.failed}`);

  if (commitMatch && commitMatch[1] !== head) {
    const msg = `${suite.file}: свидетельства сняты на ${commitMatch[1]}, а текущий HEAD ${head}`;
    if (strict) fail(msg); else res.warnings.push(msg);
  }
}

if (process.argv.includes('--json')) {
  console.log(JSON.stringify(res, null, 2));
} else {
  for (const [id, s] of Object.entries(res.suites)) {
    console.log(`${id.padEnd(14)}: ${s.passed} passed, ${s.failed} failed, ${s.errors} errors, ${s.ignored} skipped · exit ${s.exit} · ${s.commit} [${s.file}]`);
  }
  for (const w of res.warnings) console.log(`~ ${w}`);
  for (const p of res.problems) console.log(`! ${p}`);
  console.log(res.ok ? 'COUNT OK' : 'COUNT NOT OK');
}
process.exit(res.ok ? 0 : 1);
