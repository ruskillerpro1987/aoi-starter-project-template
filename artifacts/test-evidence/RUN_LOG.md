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

