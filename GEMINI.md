# Правила проекта

Проект создан из шаблона [aoi-starter-project-template](README.md): агенты работают по регламенту, работа сабов принимается через MCP-сервер AOI. Регламент и причины — [решение 0001](docs/decisions/0001-reglament.md).

## Проект
<!-- Заполнить при создании проекта из шаблона. Сейчас здесь — сам шаблон (этап 0: доводка его скриптов); перед открытием шаблона раздел возвращается к заготовке. -->
- Назначение: шаблон проекта для агентов Antigravity под проверкой AOI; этап 0 — доводка скриптов шаблона.
- Стек: Node.js (скрипты `scripts/*.mjs`, тесты на встроенном `node:test`), без зависимостей.
- Статус: в разработке.

| Что | Команда |
|---|---|
| Тесты (полный набор) | `node --test scripts/tests/*.test.mjs` |
| Проверка типов | нет |
| Сборка | нет |

Те же команды записываются в `scripts/evidence.config.json` — по ним работают гейты и приёмка.

## Какие правила действуют
- Всегда: все файлы `.agents/rules/` — [workflow](.agents/rules/workflow.md) (типы сессий, роли, остановки), [evidence](.agents/rules/evidence.md) (прогоны и доказательства), [aoi-contract](.agents/rules/aoi-contract.md) (сабы и AOI), [safety](.agents/rules/safety.md) (безопасность).
- По типу сессии — навыки `.agents/skills/`: [subtask](.agents/skills/subtask/SKILL.md) (оркестратор подзадачи), [tester](.agents/skills/tester/SKILL.md) и [builder](.agents/skills/builder/SKILL.md) (образцы заданий сабам).
- Где мы сейчас — [STATE.md](STATE.md). Что делаем — [docs/product/SPEC.md](docs/product/SPEC.md) и [docs/plan/PLAN.md](docs/plan/PLAN.md).
- При расхождении с глобальными правилами и навыками (`~/.gemini`) побеждают правила этого проекта.
