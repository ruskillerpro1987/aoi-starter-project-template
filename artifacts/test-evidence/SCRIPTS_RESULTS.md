Дата: 2026-11-28
Коммит: 7b90318  (строго хэш целевого коммита Phase 1)
Команда: node --test scripts/tests/*.test.mjs
Итог: 17 passed, 0 failed · exit 0 · RUN-019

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
