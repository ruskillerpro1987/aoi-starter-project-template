# RUN_LOG — журнал реальных запусков (генерируется scripts/evidence.mjs, вручную не редактировать)

> Сессия начата 2026-11-28T05:13:01.796Z, HEAD `29cdead`

### RUN-001 — 0.1 шаг 0
- Время: 2026-11-28T05:13:06.593Z · длительность 0.2s
- HEAD: `29cdead` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-001.log` (sha256 504b68c4c4ce2bf2)

```text
ℹ pass 4
ℹ fail 0
--- tail ---
✔ node:test, spec-репортёр: pass/fail из итоговых строк (1.6627ms)
✔ pytest: последняя итоговая строка (0.4102ms)
✔ cargo: суммирует итоги всех крейтов (0.1314ms)
✔ неизвестный формат: не распознан, без угадывания (0.2534ms)
ℹ tests 4
ℹ suites 0
ℹ pass 4
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 99.0089
```

### RUN-002 — 0.1 красный
- Время: 2026-11-28T05:15:33.655Z · длительность 8.4s
- HEAD: `32d0d42` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **1**
- Полный вывод: `artifacts/test-evidence/runs/RUN-002.log` (sha256 90f0602bc46fab53)

```text
ℹ pass 4
ℹ fail 13
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
--- tail ---
    operator: 'strictEqual',
    diff: 'simple'
  }
test at scripts\tests\verify_task.test.mjs:504:1
✖ П6: тест изолирован (копирует скрипты проекта, не трогает artifacts/test-evidence проекта и удаляет tmpDir) (635.1865ms)
  AssertionError [ERR_ASSERTION]: ожидался красный прогон (exit 1), получено 0:
  (node:14052) Warning: node:test run() is being called recursively within a test file. skipping running files.
  (Use `node --trace-warnings ...` to show where the warning was created)
  [evidence] RUN-001 exit=0 → artifacts/test-evidence/RUN_LOG.md
  0 !== 1
      at setupCycle (file:///F:/AI/aoi-starter-project-template/scripts/tests/verify_task.test.mjs:187:10)
      at TestContext.<anonymous> (file:///F:/AI/aoi-starter-project-template/scripts/tests/verify_task.test.mjs:525:5)
      at Test.runInAsyncScope (node:async_hooks:227:14)
      at Test.run (node:internal/test_runner/test:1402:25)
      at Test.processPendingSubtests (node:internal/test_runner/test:974:18)
      at Test.postRun (node:internal/test_runner/test:1542:19)
      at Test.run (node:internal/test_runner/test:1467:12)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: 0,
    expected: 1,
    operator: 'strictEqual',
    diff: 'simple'
  }
```

### RUN-003 — 0.1 красный
- Время: 2026-11-28T05:16:04.377Z · длительность 50.3s
- HEAD: `9165a10` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **1**
- Полный вывод: `artifacts/test-evidence/runs/RUN-003.log` (sha256 1036d5e77840d490)

```text
ℹ pass 11
ℹ fail 6
  AssertionError [ERR_ASSERTION]: ожидался exit 0, получено 1:
  AssertionError [ERR_ASSERTION]: ожидалась причина «освобождение файла не от оркестратора (221487e)»:
  AssertionError [ERR_ASSERTION]: ожидалась причина «освобождение файла не от оркестратора (6c2febc)»:
  AssertionError [ERR_ASSERTION]: ожидался exit 0, получено 1:
  AssertionError [ERR_ASSERTION]: ожидалась причина «освобождение не от оркестратора (99ec288)»:
  AssertionError [ERR_ASSERTION]: ожидалась причина «освобождение не от оркестратора (b4d949c)»:
--- tail ---
  ✔ Роли (check_roles): ROLES OK, 5 коммитов
  ✔ Красный гейт [SCRIPTS]: RUN-001 на 44628e3: exit 1, 0 passed, 3 failed
  ✔ Зелёный гейт [SCRIPTS]: RUN-002 на 8cb5332: 3 passed, 0 failed
  ✔ Capture [SCRIPTS_RESULTS.md]: RUN-018 на 8cb5332: 3 passed, 0 failed
  ✘ Мутации [src/calc.mjs]: MUT-005 SURVIVED на 8cb5332 — тесты не ловят изменение
  ✘ Покрытие выживших мутаций: непокрытые мутации со статусом SURVIVED: MUT-005 — причина «освобождение не от Auditor (b4d949c)»
  ✔ Целостность runs/*.log: проверено записей: 18
  ✔ Неизменность исторических логов: исторические логи в runs/ не изменялись
  ✔ Чистое дерево: нет незакоммиченных изменений отслеживаемых файлов
  TASK NOT DONE (2)
  [evidence] RUN-019 exit=1 → artifacts/test-evidence/RUN_LOG.md
      at TestContext.<anonymous> (file:///F:/AI/aoi-starter-project-template/scripts/tests/verify_task.test.mjs:435:12)
      at Test.runInAsyncScope (node:async_hooks:227:14)
      at Test.run (node:internal/test_runner/test:1402:25)
      at Test.processPendingSubtests (node:internal/test_runner/test:974:18)
      at Test.postRun (node:internal/test_runner/test:1542:19)
      at Test.run (node:internal/test_runner/test:1467:12)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: false,
    expected: true,
    operator: '==',
    diff: 'simple'
  }
```

