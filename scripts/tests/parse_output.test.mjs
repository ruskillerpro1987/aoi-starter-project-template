// Затравка набора SCRIPTS: разбор итогов тестов разных раннеров (scripts/_evidence_lib.mjs, parseTestOutput).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTestOutput } from '../_evidence_lib.mjs';

test('node:test, spec-репортёр: pass/fail из итоговых строк', () => {
  const r = parseTestOutput('✔ a\n✖ b\nℹ tests 3\nℹ pass 2\nℹ fail 1\nℹ skipped 0\n');
  assert.equal(r.parsed, true);
  assert.equal(r.framework, 'node');
  assert.equal(r.passed, 2);
  assert.equal(r.failed, 1);
});

test('pytest: последняя итоговая строка', () => {
  const r = parseTestOutput('...\n===== 41 passed, 2 failed in 2.98s =====\n');
  assert.equal(r.framework, 'pytest');
  assert.equal(r.passed, 41);
  assert.equal(r.failed, 2);
});

test('cargo: суммирует итоги всех крейтов', () => {
  const r = parseTestOutput('test result: ok. 3 passed; 0 failed; 1 ignored\ntest result: FAILED. 5 passed; 2 failed; 0 ignored\n');
  assert.equal(r.framework, 'cargo');
  assert.equal(r.passed, 8);
  assert.equal(r.failed, 2);
  assert.equal(r.ignored, 1);
});

test('неизвестный формат: не распознан, без угадывания', () => {
  const r = parseTestOutput('всё прошло отлично, 100 passed где-то в тексте\n');
  assert.equal(r.parsed, false);
  assert.equal(r.passed, 0);
});
