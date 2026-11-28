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

### RUN-004 — 0.1 шаг 0
- Время: 2026-11-28T05:19:26.035Z · длительность 54.5s
- HEAD: `6c0769a` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **1**
- Полный вывод: `artifacts/test-evidence/runs/RUN-004.log` (sha256 4b1f8d0548d87d91)

```text
ℹ pass 11
ℹ fail 6
  AssertionError [ERR_ASSERTION]: ожидался exit 0, получено 1:
  AssertionError [ERR_ASSERTION]: ожидалась причина «освобождение файла не от оркестратора (e31043f)»:
  AssertionError [ERR_ASSERTION]: ожидалась причина «освобождение файла не от оркестратора (5800afe)»:
  AssertionError [ERR_ASSERTION]: ожидался exit 0, получено 1:
  AssertionError [ERR_ASSERTION]: ожидалась причина «освобождение не от оркестратора (bfebbe7)»:
  AssertionError [ERR_ASSERTION]: ожидалась причина «освобождение не от оркестратора (bf27492)»:
--- tail ---
  ✔ Роли (check_roles): ROLES OK, 5 коммитов
  ✔ Красный гейт [SCRIPTS]: RUN-001 на 4da9c30: exit 1, 0 passed, 3 failed
  ✔ Зелёный гейт [SCRIPTS]: RUN-002 на bdfbcd1: 3 passed, 0 failed
  ✔ Capture [SCRIPTS_RESULTS.md]: RUN-018 на bdfbcd1: 3 passed, 0 failed
  ✘ Мутации [src/calc.mjs]: MUT-005 SURVIVED на bdfbcd1 — тесты не ловят изменение
  ✘ Покрытие выживших мутаций: непокрытые мутации со статусом SURVIVED: MUT-005 — причина «освобождение не от Auditor (bf27492)»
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

### RUN-005 — 0.1 тесты до коммита
- Время: 2026-11-28T05:21:19.181Z · длительность 50.6s
- HEAD: `6c0769a` · изменённых отслеживаемых файлов: 1 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-005.log` (sha256 1faaa67e6f011dd3)

```text
ℹ pass 17
ℹ fail 0
--- tail ---
✔ node:test, spec-репортёр: pass/fail из итоговых строк (1.6472ms)
✔ pytest: последняя итоговая строка (1.0393ms)
✔ cargo: суммирует итоги всех крейтов (0.1639ms)
✔ неизвестный формат: не распознан, без угадывания (0.2788ms)
✔ П1: Mutation-Exempt в последнем абзаце коммита Role: orchestrator освобождает файл (2106.1112ms)
✔ П1 граничный 1: Role: orchestrator в теле, в последнем абзаце Role: builder — файл не освобождается (2077.427ms)
✔ П1 граничный 2: Mutation-Exempt в теле, в последнем абзаце только Role: orchestrator — файл не освобождается (2264.0437ms)
✔ П1 граничный 3: в последнем абзаце смешаны Role: orchestrator и Role: builder — файл не освобождается (2073.3775ms)
✔ П2а: Mutation-Exempt файла от Role: builder отклоняется с причиной «освобождение файла не от оркестратора» (2114.5725ms)
✔ П2б: Mutation-Exempt файла от Role: tester отклоняется с причиной «освобождение файла не от оркестратора» (2127.2873ms)
✔ П3а: Mutation-Exempt для SURVIVED мутации MUT-N от Role: orchestrator засчитывается (5944.6891ms)
✔ П3б: Mutation-Exempt для SURVIVED мутации MUT-N от Role: builder отклоняется (5882.9961ms)
✔ П3в: Mutation-Exempt для SURVIVED мутации MUT-N от Role: tester отклоняется (5906.0013ms)
✔ П4: коммит с Role: auditor запрещён и в check_roles, и в verify_task (5417.7386ms)
✔ П5а: полный сквозной цикл с 4 разными KILLED-мутациями завершается TASK DONE (9 ✔) (5087.281ms)
✔ П5б: сквозной цикл с 3 разными KILLED-мутациями завершается TASK NOT DONE (4343.5844ms)
✔ П6: тест изолирован (копирует скрипты проекта, не трогает artifacts/test-evidence проекта и удаляет tmpDir) (5069.393ms)
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 50503.7336
```

### RUN-006 — 0.1 зелёный гейт
- Время: 2026-11-28T05:22:19.439Z · длительность 53.0s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-006.log` (sha256 a871718776270216)

```text
ℹ pass 17
ℹ fail 0
--- tail ---
✔ node:test, spec-репортёр: pass/fail из итоговых строк (2.0303ms)
✔ pytest: последняя итоговая строка (0.5867ms)
✔ cargo: суммирует итоги всех крейтов (0.2672ms)
✔ неизвестный формат: не распознан, без угадывания (0.4742ms)
✔ П1: Mutation-Exempt в последнем абзаце коммита Role: orchestrator освобождает файл (2165.6778ms)
✔ П1 граничный 1: Role: orchestrator в теле, в последнем абзаце Role: builder — файл не освобождается (2100.498ms)
✔ П1 граничный 2: Mutation-Exempt в теле, в последнем абзаце только Role: orchestrator — файл не освобождается (2095.9284ms)
✔ П1 граничный 3: в последнем абзаце смешаны Role: orchestrator и Role: builder — файл не освобождается (2056.9418ms)
✔ П2а: Mutation-Exempt файла от Role: builder отклоняется с причиной «освобождение файла не от оркестратора» (2120.6766ms)
✔ П2б: Mutation-Exempt файла от Role: tester отклоняется с причиной «освобождение файла не от оркестратора» (2088.3625ms)
✔ П3а: Mutation-Exempt для SURVIVED мутации MUT-N от Role: orchestrator засчитывается (5970.2172ms)
✔ П3б: Mutation-Exempt для SURVIVED мутации MUT-N от Role: builder отклоняется (5863.8177ms)
✔ П3в: Mutation-Exempt для SURVIVED мутации MUT-N от Role: tester отклоняется (5903.9485ms)
✔ П4: коммит с Role: auditor запрещён и в check_roles, и в verify_task (5846.9745ms)
✔ П5а: полный сквозной цикл с 4 разными KILLED-мутациями завершается TASK DONE (9 ✔) (6411.3617ms)
✔ П5б: сквозной цикл с 3 разными KILLED-мутациями завершается TASK NOT DONE (4643.7588ms)
✔ П6: тест изолирован (копирует скрипты проекта, не трогает artifacts/test-evidence проекта и удаляет tmpDir) (5626.758ms)
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 52987.3923
```

### MUT-001 — every -> some для ролей в последнем абзаце (начат)
### RUN-007 — MUT-001 baseline
- Время: 2026-11-28T05:23:24.866Z · длительность 54.9s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-007.log` (sha256 891003ca927a11b5)

```text
ℹ pass 17
ℹ fail 0
--- tail ---
✔ node:test, spec-репортёр: pass/fail из итоговых строк (2.4726ms)
✔ pytest: последняя итоговая строка (0.4339ms)
✔ cargo: суммирует итоги всех крейтов (0.1666ms)
✔ неизвестный формат: не распознан, без угадывания (0.2803ms)
✔ П1: Mutation-Exempt в последнем абзаце коммита Role: orchestrator освобождает файл (2178.6053ms)
✔ П1 граничный 1: Role: orchestrator в теле, в последнем абзаце Role: builder — файл не освобождается (2155.4662ms)
✔ П1 граничный 2: Mutation-Exempt в теле, в последнем абзаце только Role: orchestrator — файл не освобождается (2123.605ms)
✔ П1 граничный 3: в последнем абзаце смешаны Role: orchestrator и Role: builder — файл не освобождается (2150.8802ms)
✔ П2а: Mutation-Exempt файла от Role: builder отклоняется с причиной «освобождение файла не от оркестратора» (2559.618ms)
✔ П2б: Mutation-Exempt файла от Role: tester отклоняется с причиной «освобождение файла не от оркестратора» (2227.5961ms)
✔ П3а: Mutation-Exempt для SURVIVED мутации MUT-N от Role: orchestrator засчитывается (6117.3834ms)
✔ П3б: Mutation-Exempt для SURVIVED мутации MUT-N от Role: builder отклоняется (6225.1914ms)
✔ П3в: Mutation-Exempt для SURVIVED мутации MUT-N от Role: tester отклоняется (6169.9936ms)
✔ П4: коммит с Role: auditor запрещён и в check_roles, и в verify_task (5512.6353ms)
✔ П5а: полный сквозной цикл с 4 разными KILLED-мутациями завершается TASK DONE (9 ✔) (5960.739ms)
✔ П5б: сквозной цикл с 3 разными KILLED-мутациями завершается TASK NOT DONE (4884.7643ms)
✔ П6: тест изолирован (копирует скрипты проекта, не трогает artifacts/test-evidence проекта и удаляет tmpDir) (6495.0418ms)
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 54849.2307
```

### RUN-008 — MUT-001 mutant
- Время: 2026-11-28T05:24:19.859Z · длительность 53.5s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 1 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **1**
- Полный вывод: `artifacts/test-evidence/runs/RUN-008.log` (sha256 3238414e7e0483a9)

```text
ℹ pass 16
ℹ fail 1
  AssertionError [ERR_ASSERTION]: ожидалась ✘ Мутации [src/calc.mjs]:
--- tail ---
  ✘ Роли (check_roles): 32dd8b8 «chore: mixed roles in trailer»: несколько ролей в одном коммите: orchestrator, builder
  ✔ Красный гейт [SCRIPTS]: RUN-001 на c00baed: exit 1, 0 passed, 3 failed
  ✔ Зелёный гейт [SCRIPTS]: RUN-002 на 0356782: 3 passed, 0 failed
  ✔ Capture [SCRIPTS_RESULTS.md]: RUN-003 на 0356782: 3 passed, 0 failed
  ✔ Покрытие выживших мутаций: нет SURVIVED мутаций в диапазоне
  ✔ Целостность runs/*.log: проверено записей: 3
  ✔ Неизменность исторических логов: исторические логи в runs/ не изменялись
  ✔ Чистое дерево: нет незакоммиченных изменений отслеживаемых файлов
  ~ мутации для src/calc.mjs не требуются по трейлеру Mutation-Exempt: смешанные роли — освобождено с одобрения человека
  TASK NOT DONE (1)
  [evidence] RUN-004 exit=1 → artifacts/test-evidence/RUN_LOG.md
      at TestContext.<anonymous> (file:///F:/AI/aoi-starter-project-template/scripts/tests/verify_task.test.mjs:311:12)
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

### RUN-009 — MUT-001 restored
- Время: 2026-11-28T05:25:13.421Z · длительность 51.9s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-009.log` (sha256 d06b08130cc0e895)

```text
ℹ pass 17
ℹ fail 0
--- tail ---
✔ node:test, spec-репортёр: pass/fail из итоговых строк (2.47ms)
✔ pytest: последняя итоговая строка (0.4657ms)
✔ cargo: суммирует итоги всех крейтов (0.1578ms)
✔ неизвестный формат: не распознан, без угадывания (0.2713ms)
✔ П1: Mutation-Exempt в последнем абзаце коммита Role: orchestrator освобождает файл (2098.8287ms)
✔ П1 граничный 1: Role: orchestrator в теле, в последнем абзаце Role: builder — файл не освобождается (2210.295ms)
✔ П1 граничный 2: Mutation-Exempt в теле, в последнем абзаце только Role: orchestrator — файл не освобождается (2053.3172ms)
✔ П1 граничный 3: в последнем абзаце смешаны Role: orchestrator и Role: builder — файл не освобождается (2098.0864ms)
✔ П2а: Mutation-Exempt файла от Role: builder отклоняется с причиной «освобождение файла не от оркестратора» (2068.8231ms)
✔ П2б: Mutation-Exempt файла от Role: tester отклоняется с причиной «освобождение файла не от оркестратора» (2071.9128ms)
✔ П3а: Mutation-Exempt для SURVIVED мутации MUT-N от Role: orchestrator засчитывается (5844.5139ms)
✔ П3б: Mutation-Exempt для SURVIVED мутации MUT-N от Role: builder отклоняется (6572.0561ms)
✔ П3в: Mutation-Exempt для SURVIVED мутации MUT-N от Role: tester отклоняется (6029.1773ms)
✔ П4: коммит с Role: auditor запрещён и в check_roles, и в verify_task (5622.479ms)
✔ П5а: полный сквозной цикл с 4 разными KILLED-мутациями завершается TASK DONE (9 ✔) (5193.4241ms)
✔ П5б: сквозной цикл с 3 разными KILLED-мутациями завершается TASK NOT DONE (4666.3558ms)
✔ П6: тест изолирован (копирует скрипты проекта, не трогает artifacts/test-evidence проекта и удаляет tmpDir) (5191.9299ms)
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 51802.1072
```

### MUT-001 — итог: every -> some для ролей в последнем абзаце
- HEAD: `7b90318`
- blob: `ec101834849fa7fb436d2168d76a5fc743dab89b`
- Файл: `scripts/verify_task.mjs` (sha256: 4ae7491f115b69c065caf24a4752bee0039cd3c69a80d7985b9c449c6eba1ac1 · sha256 до/после: 4ae7491f115b / 4ae7491f115b)
- Мутация: `roleLinesInLastPara.every((l) => /^Role:\s*orchestrator$/i.test(l))` → `roleLinesInLastPara.some((l) => /^Role:\s*orchestrator$/i.test(l))`
- Команда: `node --test scripts/tests/*.test.mjs`
- Прогоны: baseline RUN-007 (exit 0) · mutant RUN-008 (exit 1) · restored RUN-009 (exit 0)
- **Вердикт: KILLED (тест поймал мутацию: 1 из 17 failed)**

### MUT-002 — orchestrator -> auditor для Mutation-Exempt (начат)
### RUN-010 — MUT-002 baseline
- Время: 2026-11-28T05:26:11.249Z · длительность 50.8s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-010.log` (sha256 a9cf7c455ac3250a)

```text
ℹ pass 17
ℹ fail 0
--- tail ---
✔ node:test, spec-репортёр: pass/fail из итоговых строк (1.9288ms)
✔ pytest: последняя итоговая строка (1.3315ms)
✔ cargo: суммирует итоги всех крейтов (0.2262ms)
✔ неизвестный формат: не распознан, без угадывания (0.3173ms)
✔ П1: Mutation-Exempt в последнем абзаце коммита Role: orchestrator освобождает файл (2121.3265ms)
✔ П1 граничный 1: Role: orchestrator в теле, в последнем абзаце Role: builder — файл не освобождается (2078.2678ms)
✔ П1 граничный 2: Mutation-Exempt в теле, в последнем абзаце только Role: orchestrator — файл не освобождается (2145.9956ms)
✔ П1 граничный 3: в последнем абзаце смешаны Role: orchestrator и Role: builder — файл не освобождается (2207.6677ms)
✔ П2а: Mutation-Exempt файла от Role: builder отклоняется с причиной «освобождение файла не от оркестратора» (2164.8841ms)
✔ П2б: Mutation-Exempt файла от Role: tester отклоняется с причиной «освобождение файла не от оркестратора» (2218.8948ms)
✔ П3а: Mutation-Exempt для SURVIVED мутации MUT-N от Role: orchestrator засчитывается (5914.7034ms)
✔ П3б: Mutation-Exempt для SURVIVED мутации MUT-N от Role: builder отклоняется (6125.4778ms)
✔ П3в: Mutation-Exempt для SURVIVED мутации MUT-N от Role: tester отклоняется (5863.9828ms)
✔ П4: коммит с Role: auditor запрещён и в check_roles, и в verify_task (5251.929ms)
✔ П5а: полный сквозной цикл с 4 разными KILLED-мутациями завершается TASK DONE (9 ✔) (5107.4976ms)
✔ П5б: сквозной цикл с 3 разными KILLED-мутациями завершается TASK NOT DONE (4322.4682ms)
✔ П6: тест изолирован (копирует скрипты проекта, не трогает artifacts/test-evidence проекта и удаляет tmpDir) (5096.6216ms)
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 50707.3943
```

### RUN-011 — MUT-002 mutant
- Время: 2026-11-28T05:27:02.092Z · длительность 52.2s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 1 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **1**
- Полный вывод: `artifacts/test-evidence/runs/RUN-011.log` (sha256 543a4cc77a786a83)

```text
ℹ pass 15
ℹ fail 2
  AssertionError [ERR_ASSERTION]: ожидался exit 0, получено 1:
  AssertionError [ERR_ASSERTION]: ожидался exit 0, получено 1:
--- tail ---
  ✔ Красный гейт [SCRIPTS]: RUN-001 на a61f42f: exit 1, 0 passed, 3 failed
  ✔ Зелёный гейт [SCRIPTS]: RUN-002 на 2e09cc4: 3 passed, 0 failed
  ✔ Capture [SCRIPTS_RESULTS.md]: RUN-018 на 2e09cc4: 3 passed, 0 failed
  ✘ Мутации [src/calc.mjs]: MUT-005 SURVIVED на 2e09cc4 — тесты не ловят изменение
  ✘ Покрытие выживших мутаций: непокрытые мутации со статусом SURVIVED: MUT-005 — причина «освобождение не от оркестратора (9401105)»
  ✔ Целостность runs/*.log: проверено записей: 18
  ✔ Неизменность исторических логов: исторические логи в runs/ не изменялись
  ✔ Чистое дерево: нет незакоммиченных изменений отслеживаемых файлов
  TASK NOT DONE (2)
  [evidence] RUN-019 exit=1 → artifacts/test-evidence/RUN_LOG.md
  1 !== 0
      at TestContext.<anonymous> (file:///F:/AI/aoi-starter-project-template/scripts/tests/verify_task.test.mjs:387:12)
      at Test.runInAsyncScope (node:async_hooks:227:14)
      at Test.run (node:internal/test_runner/test:1402:25)
      at Test.processPendingSubtests (node:internal/test_runner/test:974:18)
      at Test.postRun (node:internal/test_runner/test:1542:19)
      at Test.run (node:internal/test_runner/test:1467:12)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: 1,
    expected: 0,
    operator: 'strictEqual',
    diff: 'simple'
  }
```

### RUN-012 — MUT-002 restored
- Время: 2026-11-28T05:27:54.361Z · длительность 52.4s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-012.log` (sha256 e06f98f9c28062e5)

```text
ℹ pass 17
ℹ fail 0
--- tail ---
✔ node:test, spec-репортёр: pass/fail из итоговых строк (2.284ms)
✔ pytest: последняя итоговая строка (1.248ms)
✔ cargo: суммирует итоги всех крейтов (0.1703ms)
✔ неизвестный формат: не распознан, без угадывания (0.5742ms)
✔ П1: Mutation-Exempt в последнем абзаце коммита Role: orchestrator освобождает файл (2214.4637ms)
✔ П1 граничный 1: Role: orchestrator в теле, в последнем абзаце Role: builder — файл не освобождается (2113.4733ms)
✔ П1 граничный 2: Mutation-Exempt в теле, в последнем абзаце только Role: orchestrator — файл не освобождается (2130.1884ms)
✔ П1 граничный 3: в последнем абзаце смешаны Role: orchestrator и Role: builder — файл не освобождается (2094.2228ms)
✔ П2а: Mutation-Exempt файла от Role: builder отклоняется с причиной «освобождение файла не от оркестратора» (2109.7371ms)
✔ П2б: Mutation-Exempt файла от Role: tester отклоняется с причиной «освобождение файла не от оркестратора» (2095.1123ms)
✔ П3а: Mutation-Exempt для SURVIVED мутации MUT-N от Role: orchestrator засчитывается (5938.0404ms)
✔ П3б: Mutation-Exempt для SURVIVED мутации MUT-N от Role: builder отклоняется (6059.1124ms)
✔ П3в: Mutation-Exempt для SURVIVED мутации MUT-N от Role: tester отклоняется (5906.8029ms)
✔ П4: коммит с Role: auditor запрещён и в check_roles, и в verify_task (5345.6965ms)
✔ П5а: полный сквозной цикл с 4 разными KILLED-мутациями завершается TASK DONE (9 ✔) (6273.8673ms)
✔ П5б: сквозной цикл с 3 разными KILLED-мутациями завершается TASK NOT DONE (4568.7477ms)
✔ П6: тест изолирован (копирует скрипты проекта, не трогает artifacts/test-evidence проекта и удаляет tmpDir) (5382.7126ms)
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 52329.8583
```

### MUT-002 — итог: orchestrator -> auditor для Mutation-Exempt
- HEAD: `7b90318`
- blob: `ec101834849fa7fb436d2168d76a5fc743dab89b`
- Файл: `scripts/verify_task.mjs` (sha256: 4ae7491f115b69c065caf24a4752bee0039cd3c69a80d7985b9c449c6eba1ac1 · sha256 до/после: 4ae7491f115b / 4ae7491f115b)
- Мутация: `/^Role:\s*orchestrator$/i` → `/^Role:\s*auditor$/i`
- Команда: `node --test scripts/tests/*.test.mjs`
- Прогоны: baseline RUN-010 (exit 0) · mutant RUN-011 (exit 1) · restored RUN-012 (exit 0)
- **Вердикт: KILLED (тест поймал мутацию: 2 из 17 failed)**

### MUT-003 — текст предупреждения Mutation-Exempt (начат)
### RUN-013 — MUT-003 baseline
- Время: 2026-11-28T05:28:49.644Z · длительность 52.9s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-013.log` (sha256 63109e703bce3287)

```text
ℹ pass 17
ℹ fail 0
--- tail ---
✔ node:test, spec-репортёр: pass/fail из итоговых строк (2.1816ms)
✔ pytest: последняя итоговая строка (0.6451ms)
✔ cargo: суммирует итоги всех крейтов (0.2282ms)
✔ неизвестный формат: не распознан, без угадывания (0.4109ms)
✔ П1: Mutation-Exempt в последнем абзаце коммита Role: orchestrator освобождает файл (2220.5509ms)
✔ П1 граничный 1: Role: orchestrator в теле, в последнем абзаце Role: builder — файл не освобождается (2310.5164ms)
✔ П1 граничный 2: Mutation-Exempt в теле, в последнем абзаце только Role: orchestrator — файл не освобождается (2270.0424ms)
✔ П1 граничный 3: в последнем абзаце смешаны Role: orchestrator и Role: builder — файл не освобождается (2241.2234ms)
✔ П2а: Mutation-Exempt файла от Role: builder отклоняется с причиной «освобождение файла не от оркестратора» (2203.9378ms)
✔ П2б: Mutation-Exempt файла от Role: tester отклоняется с причиной «освобождение файла не от оркестратора» (2179.856ms)
✔ П3а: Mutation-Exempt для SURVIVED мутации MUT-N от Role: orchestrator засчитывается (6166.3507ms)
✔ П3б: Mutation-Exempt для SURVIVED мутации MUT-N от Role: builder отклоняется (6230.3538ms)
✔ П3в: Mutation-Exempt для SURVIVED мутации MUT-N от Role: tester отклоняется (6257.7931ms)
✔ П4: коммит с Role: auditor запрещён и в check_roles, и в verify_task (5635.4004ms)
✔ П5а: полный сквозной цикл с 4 разными KILLED-мутациями завершается TASK DONE (9 ✔) (5373.9561ms)
✔ П5б: сквозной цикл с 3 разными KILLED-мутациями завершается TASK NOT DONE (4503.2094ms)
✔ П6: тест изолирован (копирует скрипты проекта, не трогает artifacts/test-evidence проекта и удаляет tmpDir) (5143.8943ms)
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 52827.5142
```

### RUN-014 — MUT-003 mutant
- Время: 2026-11-28T05:29:42.617Z · длительность 54.1s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 1 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **1**
- Полный вывод: `artifacts/test-evidence/runs/RUN-014.log` (sha256 08a08bc6dea9dbcb)

```text
ℹ pass 16
ℹ fail 1
  AssertionError [ERR_ASSERTION]: нет точного предупреждения об освобождении:
--- tail ---
  AssertionError [ERR_ASSERTION]: нет точного предупреждения об освобождении:
  Задача 526297c..50d7cd0 · последний коммит с кодом 24bded5
  ✔ Роли (check_roles): ROLES OK, 5 коммитов
  ✔ Красный гейт [SCRIPTS]: RUN-001 на 4427ea7: exit 1, 0 passed, 3 failed
  ✔ Зелёный гейт [SCRIPTS]: RUN-002 на 24bded5: 3 passed, 0 failed
  ✔ Capture [SCRIPTS_RESULTS.md]: RUN-003 на 24bded5: 3 passed, 0 failed
  ✔ Покрытие выживших мутаций: нет SURVIVED мутаций в диапазоне
  ✔ Целостность runs/*.log: проверено записей: 3
  ✔ Неизменность исторических логов: исторические логи в runs/ не изменялись
  ✔ Чистое дерево: нет незакоммиченных изменений отслеживаемых файлов
  ~ мутации для src/calc.mjs не требуются по трейлеру Mutation-Exempt: тривиальная логика — аудитор проверяет обоснование
  TASK DONE
  [evidence] RUN-004 exit=0 → artifacts/test-evidence/RUN_LOG.md
      at TestContext.<anonymous> (file:///F:/AI/aoi-starter-project-template/scripts/tests/verify_task.test.mjs:244:12)
      at Test.runInAsyncScope (node:async_hooks:227:14)
      at Test.run (node:internal/test_runner/test:1402:25)
      at Test.start (node:internal/test_runner/test:1262:17)
      at startSubtestAfterBootstrap (node:internal/test_runner/harness:387:17) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: false,
    expected: true,
    operator: '==',
    diff: 'simple'
  }
```

### RUN-015 — MUT-003 restored
- Время: 2026-11-28T05:30:36.823Z · длительность 53.5s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-015.log` (sha256 9f8e9cf685b1364c)

```text
ℹ pass 17
ℹ fail 0
--- tail ---
✔ node:test, spec-репортёр: pass/fail из итоговых строк (2.4393ms)
✔ pytest: последняя итоговая строка (1.5023ms)
✔ cargo: суммирует итоги всех крейтов (0.2241ms)
✔ неизвестный формат: не распознан, без угадывания (0.3626ms)
✔ П1: Mutation-Exempt в последнем абзаце коммита Role: orchestrator освобождает файл (2206.2751ms)
✔ П1 граничный 1: Role: orchestrator в теле, в последнем абзаце Role: builder — файл не освобождается (2160.3813ms)
✔ П1 граничный 2: Mutation-Exempt в теле, в последнем абзаце только Role: orchestrator — файл не освобождается (2219.1945ms)
✔ П1 граничный 3: в последнем абзаце смешаны Role: orchestrator и Role: builder — файл не освобождается (2210.3934ms)
✔ П2а: Mutation-Exempt файла от Role: builder отклоняется с причиной «освобождение файла не от оркестратора» (2186.8489ms)
✔ П2б: Mutation-Exempt файла от Role: tester отклоняется с причиной «освобождение файла не от оркестратора» (2211.7458ms)
✔ П3а: Mutation-Exempt для SURVIVED мутации MUT-N от Role: orchestrator засчитывается (6359.3466ms)
✔ П3б: Mutation-Exempt для SURVIVED мутации MUT-N от Role: builder отклоняется (6287.8947ms)
✔ П3в: Mutation-Exempt для SURVIVED мутации MUT-N от Role: tester отклоняется (6186.5957ms)
✔ П4: коммит с Role: auditor запрещён и в check_roles, и в verify_task (5725.4357ms)
✔ П5а: полный сквозной цикл с 4 разными KILLED-мутациями завершается TASK DONE (9 ✔) (5526.7318ms)
✔ П5б: сквозной цикл с 3 разными KILLED-мутациями завершается TASK NOT DONE (4578.1503ms)
✔ П6: тест изолирован (копирует скрипты проекта, не трогает artifacts/test-evidence проекта и удаляет tmpDir) (5493.9946ms)
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 53439.3598
```

### MUT-003 — итог: текст предупреждения Mutation-Exempt
- HEAD: `7b90318`
- blob: `ec101834849fa7fb436d2168d76a5fc743dab89b`
- Файл: `scripts/verify_task.mjs` (sha256: 4ae7491f115b69c065caf24a4752bee0039cd3c69a80d7985b9c449c6eba1ac1 · sha256 до/после: 4ae7491f115b / 4ae7491f115b)
- Мутация: `— освобождено с одобрения человека` → `— аудитор проверяет обоснование`
- Команда: `node --test scripts/tests/*.test.mjs`
- Прогоны: baseline RUN-013 (exit 0) · mutant RUN-014 (exit 1) · restored RUN-015 (exit 0)
- **Вердикт: KILLED (тест поймал мутацию: 1 из 17 failed)**

### MUT-004 — порог min_killed_per_file >= -> > (начат)
### RUN-016 — MUT-004 baseline
- Время: 2026-11-28T05:31:39.124Z · длительность 52.7s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-016.log` (sha256 1f5540a7dcb334d9)

```text
ℹ pass 17
ℹ fail 0
--- tail ---
✔ node:test, spec-репортёр: pass/fail из итоговых строк (1.9445ms)
✔ pytest: последняя итоговая строка (0.437ms)
✔ cargo: суммирует итоги всех крейтов (0.1474ms)
✔ неизвестный формат: не распознан, без угадывания (0.3376ms)
✔ П1: Mutation-Exempt в последнем абзаце коммита Role: orchestrator освобождает файл (2254.5158ms)
✔ П1 граничный 1: Role: orchestrator в теле, в последнем абзаце Role: builder — файл не освобождается (2187.9888ms)
✔ П1 граничный 2: Mutation-Exempt в теле, в последнем абзаце только Role: orchestrator — файл не освобождается (2195.3765ms)
✔ П1 граничный 3: в последнем абзаце смешаны Role: orchestrator и Role: builder — файл не освобождается (2192.15ms)
✔ П2а: Mutation-Exempt файла от Role: builder отклоняется с причиной «освобождение файла не от оркестратора» (2225.7351ms)
✔ П2б: Mutation-Exempt файла от Role: tester отклоняется с причиной «освобождение файла не от оркестратора» (2323.7523ms)
✔ П3а: Mutation-Exempt для SURVIVED мутации MUT-N от Role: orchestrator засчитывается (6239.0843ms)
✔ П3б: Mutation-Exempt для SURVIVED мутации MUT-N от Role: builder отклоняется (6227.8124ms)
✔ П3в: Mutation-Exempt для SURVIVED мутации MUT-N от Role: tester отклоняется (6177.8335ms)
✔ П4: коммит с Role: auditor запрещён и в check_roles, и в verify_task (5437.0185ms)
✔ П5а: полный сквозной цикл с 4 разными KILLED-мутациями завершается TASK DONE (9 ✔) (5256.6217ms)
✔ П5б: сквозной цикл с 3 разными KILLED-мутациями завершается TASK NOT DONE (4523.3407ms)
✔ П6: тест изолирован (копирует скрипты проекта, не трогает artifacts/test-evidence проекта и удаляет tmpDir) (5270.5951ms)
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 52595.1786
```

### RUN-017 — MUT-004 mutant
- Время: 2026-11-28T05:32:31.853Z · длительность 52.5s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 1 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **1**
- Полный вывод: `artifacts/test-evidence/runs/RUN-017.log` (sha256 74f72ceb3d4dd79b)

```text
ℹ pass 14
ℹ fail 3
  AssertionError [ERR_ASSERTION]: ожидался exit 0, получено 1:
  AssertionError [ERR_ASSERTION]: ожидался exit 0, получено 1:
  AssertionError [ERR_ASSERTION]: ожидался exit 0:
--- tail ---
  ✔ Красный гейт [SCRIPTS]: RUN-001 на 8d405ec: exit 1, 0 passed, 3 failed
  ✔ Зелёный гейт [SCRIPTS]: RUN-002 на 63f1c2f: 3 passed, 0 failed
  ✔ Capture [SCRIPTS_RESULTS.md]: RUN-015 на 63f1c2f: 3 passed, 0 failed
  ✘ Мутации [src/calc.mjs]: недостаточно разных KILLED-мутаций на текущей версии файла: есть 4, нужно 4 (MUT-001, MUT-002, MUT-003, MUT-004)
  ✔ Покрытие выживших мутаций: нет SURVIVED мутаций в диапазоне
  ✔ Целостность runs/*.log: проверено записей: 15
  ✔ Неизменность исторических логов: исторические логи в runs/ не изменялись
  ✔ Чистое дерево: нет незакоммиченных изменений отслеживаемых файлов
  TASK NOT DONE (1)
  [evidence] RUN-016 exit=1 → artifacts/test-evidence/RUN_LOG.md
  1 !== 0
      at TestContext.<anonymous> (file:///F:/AI/aoi-starter-project-template/scripts/tests/verify_task.test.mjs:528:12)
      at Test.runInAsyncScope (node:async_hooks:227:14)
      at Test.run (node:internal/test_runner/test:1402:25)
      at Test.processPendingSubtests (node:internal/test_runner/test:974:18)
      at Test.postRun (node:internal/test_runner/test:1542:19)
      at Test.run (node:internal/test_runner/test:1467:12)
      at async Test.processPendingSubtests (node:internal/test_runner/test:974:7) {
    generatedMessage: false,
    code: 'ERR_ASSERTION',
    actual: 1,
    expected: 0,
    operator: 'strictEqual',
    diff: 'simple'
  }
```

### RUN-018 — MUT-004 restored
- Время: 2026-11-28T05:33:24.401Z · длительность 53.1s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-018.log` (sha256 643eaf0c17e2db14)

```text
ℹ pass 17
ℹ fail 0
--- tail ---
✔ node:test, spec-репортёр: pass/fail из итоговых строк (1.7733ms)
✔ pytest: последняя итоговая строка (1.5312ms)
✔ cargo: суммирует итоги всех крейтов (0.2602ms)
✔ неизвестный формат: не распознан, без угадывания (0.5409ms)
✔ П1: Mutation-Exempt в последнем абзаце коммита Role: orchestrator освобождает файл (2163.0168ms)
✔ П1 граничный 1: Role: orchestrator в теле, в последнем абзаце Role: builder — файл не освобождается (2204.4687ms)
✔ П1 граничный 2: Mutation-Exempt в теле, в последнем абзаце только Role: orchestrator — файл не освобождается (2211.7066ms)
✔ П1 граничный 3: в последнем абзаце смешаны Role: orchestrator и Role: builder — файл не освобождается (2261.3621ms)
✔ П2а: Mutation-Exempt файла от Role: builder отклоняется с причиной «освобождение файла не от оркестратора» (2195.7228ms)
✔ П2б: Mutation-Exempt файла от Role: tester отклоняется с причиной «освобождение файла не от оркестратора» (2203.8926ms)
✔ П3а: Mutation-Exempt для SURVIVED мутации MUT-N от Role: orchestrator засчитывается (6209.9464ms)
✔ П3б: Mutation-Exempt для SURVIVED мутации MUT-N от Role: builder отклоняется (6259.8869ms)
✔ П3в: Mutation-Exempt для SURVIVED мутации MUT-N от Role: tester отклоняется (6066.0266ms)
✔ П4: коммит с Role: auditor запрещён и в check_roles, и в verify_task (5756.1628ms)
✔ П5а: полный сквозной цикл с 4 разными KILLED-мутациями завершается TASK DONE (9 ✔) (5450.8807ms)
✔ П5б: сквозной цикл с 3 разными KILLED-мутациями завершается TASK NOT DONE (4566.0192ms)
✔ П6: тест изолирован (копирует скрипты проекта, не трогает artifacts/test-evidence проекта и удаляет tmpDir) (5379.5888ms)
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 53013.7834
```

### MUT-004 — итог: порог min_killed_per_file >= -> >
- HEAD: `7b90318`
- blob: `ec101834849fa7fb436d2168d76a5fc743dab89b`
- Файл: `scripts/verify_task.mjs` (sha256: 4ae7491f115b69c065caf24a4752bee0039cd3c69a80d7985b9c449c6eba1ac1 · sha256 до/после: 4ae7491f115b / 4ae7491f115b)
- Мутация: `distinctCount >= minKilledPerFile` → `distinctCount > minKilledPerFile`
- Команда: `node --test scripts/tests/*.test.mjs`
- Прогоны: baseline RUN-016 (exit 0) · mutant RUN-017 (exit 1) · restored RUN-018 (exit 0)
- **Вердикт: KILLED (тест поймал мутацию: 3 из 17 failed)**

### RUN-019 — capture SCRIPTS_RESULTS.md
- Время: 2026-11-28T05:34:20.854Z · длительность 52.9s
- HEAD: `7b90318` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node --test scripts/tests/*.test.mjs`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-019.log` (sha256 9dff3d0c3c41deb8)

```text
ℹ pass 17
ℹ fail 0
--- tail ---
✔ node:test, spec-репортёр: pass/fail из итоговых строк (2.7225ms)
✔ pytest: последняя итоговая строка (0.6569ms)
✔ cargo: суммирует итоги всех крейтов (0.2069ms)
✔ неизвестный формат: не распознан, без угадывания (0.3314ms)
✔ П1: Mutation-Exempt в последнем абзаце коммита Role: orchestrator освобождает файл (2251.1918ms)
✔ П1 граничный 1: Role: orchestrator в теле, в последнем абзаце Role: builder — файл не освобождается (2229.8431ms)
✔ П1 граничный 2: Mutation-Exempt в теле, в последнем абзаце только Role: orchestrator — файл не освобождается (2230.1906ms)
✔ П1 граничный 3: в последнем абзаце смешаны Role: orchestrator и Role: builder — файл не освобождается (2232.5414ms)
✔ П2а: Mutation-Exempt файла от Role: builder отклоняется с причиной «освобождение файла не от оркестратора» (2268.3ms)
✔ П2б: Mutation-Exempt файла от Role: tester отклоняется с причиной «освобождение файла не от оркестратора» (2265.8293ms)
✔ П3а: Mutation-Exempt для SURVIVED мутации MUT-N от Role: orchestrator засчитывается (6220.4599ms)
✔ П3б: Mutation-Exempt для SURVIVED мутации MUT-N от Role: builder отклоняется (6094.8495ms)
✔ П3в: Mutation-Exempt для SURVIVED мутации MUT-N от Role: tester отклоняется (6119.5224ms)
✔ П4: коммит с Role: auditor запрещён и в check_roles, и в verify_task (5573.6946ms)
✔ П5а: полный сквозной цикл с 4 разными KILLED-мутациями завершается TASK DONE (9 ✔) (5283.9125ms)
✔ П5б: сквозной цикл с 3 разными KILLED-мутациями завершается TASK NOT DONE (4640.3776ms)
✔ П6: тест изолирован (копирует скрипты проекта, не трогает artifacts/test-evidence проекта и удаляет tmpDir) (5367.1188ms)
ℹ tests 17
ℹ suites 0
ℹ pass 17
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 52870.9672
```

### RUN-020 — 0.1 verify
- Время: 2026-11-28T05:35:25.205Z · длительность 0.3s
- HEAD: `07949c1` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node scripts/verify_task.mjs --base 29cdead41bea7d727c61103dc782ae16cd35b7c7`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-020.log` (sha256 6acb1fd1dd0bd0ac)

```text
Задача 29cdead..07949c1 · последний коммит с кодом 7b90318
✔ Роли (check_roles): ROLES OK, 6 коммитов
✔ Красный гейт [SCRIPTS]: RUN-003 на 9165a10: exit 1, 11 passed, 6 failed
✔ Зелёный гейт [SCRIPTS]: RUN-006 на 7b90318: 17 passed, 0 failed
✔ Capture [SCRIPTS_RESULTS.md]: RUN-019 на 7b90318: 17 passed, 0 failed
✔ Мутации [scripts/verify_task.mjs]: MUT-001, MUT-002, MUT-003, MUT-004 (4/4 разных KILLED на текущей версии, на 7b90318: MUT-001, MUT-002, MUT-003, MUT-004)
✔ Покрытие выживших мутаций: нет SURVIVED мутаций в диапазоне
✔ Целостность runs/*.log: проверено записей: 19
✔ Неизменность исторических логов: исторические логи в runs/ не изменялись
✔ Чистое дерево: нет незакоммиченных изменений отслеживаемых файлов
TASK DONE
```

### RUN-021 — 0.1 verify
- Время: 2026-11-28T05:37:30.030Z · длительность 0.3s
- HEAD: `07949c1` · изменённых отслеживаемых файлов: 0 · неотслеживаемых в watch_paths: 0
- Команда: `node scripts/verify_task.mjs --base 29cdead41bea7d727c61103dc782ae16cd35b7c7`
- Код выхода: **0**
- Полный вывод: `artifacts/test-evidence/runs/RUN-021.log` (sha256 59b67e66f74e2d42)

```text
Задача 29cdead..07949c1 · последний коммит с кодом 7b90318
✔ Роли (check_roles): ROLES OK, 6 коммитов
✔ Красный гейт [SCRIPTS]: RUN-003 на 9165a10: exit 1, 11 passed, 6 failed
✔ Зелёный гейт [SCRIPTS]: RUN-006 на 7b90318: 17 passed, 0 failed
✔ Capture [SCRIPTS_RESULTS.md]: RUN-019 на 7b90318: 17 passed, 0 failed
✔ Мутации [scripts/verify_task.mjs]: MUT-001, MUT-002, MUT-003, MUT-004 (4/4 разных KILLED на текущей версии, на 7b90318: MUT-001, MUT-002, MUT-003, MUT-004)
✔ Покрытие выживших мутаций: нет SURVIVED мутаций в диапазоне
✔ Целостность runs/*.log: проверено записей: 20
✔ Неизменность исторических логов: исторические логи в runs/ не изменялись
✔ Чистое дерево: нет незакоммиченных изменений отслеживаемых файлов
TASK DONE
```

