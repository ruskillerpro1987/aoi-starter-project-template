# Правила проекта

Проект создан из шаблона [aoi-starter-project-template](README.md): агенты работают по регламенту, работа сабов принимается через MCP-сервер AOI. Регламент и причины — [решение 0001](docs/decisions/0001-reglament.md).

## Проект
<!-- Заполнить при создании проекта из шаблона. -->
- Назначение: <что это за продукт, одной строкой>.
- Стек: <языки, фреймворки>.
- Статус: <в разработке | архив — правка кода только по явной просьбе человека>.

| Что | Команда |
|---|---|
| Тесты (полный набор) | <например: npm test · pytest · cargo test> |
| Проверка типов | <например: npx tsc --noEmit · mypy . · cargo clippy -- -D warnings> |
| Сборка | <например: npm run build · cargo build> |

Те же команды записываются в `scripts/evidence.config.json` — по ним работают гейты и приёмка.

## Какие правила действуют
- Всегда: все файлы `.agents/rules/` — [workflow](.agents/rules/workflow.md) (типы сессий, роли, остановки), [evidence](.agents/rules/evidence.md) (прогоны и доказательства), [aoi-contract](.agents/rules/aoi-contract.md) (сабы и AOI), [safety](.agents/rules/safety.md) (безопасность).
- По типу сессии — навыки `.agents/skills/`: [subtask](.agents/skills/subtask/SKILL.md) (оркестратор подзадачи), [tester](.agents/skills/tester/SKILL.md) и [builder](.agents/skills/builder/SKILL.md) (образцы заданий сабам).
- Где мы сейчас — [STATE.md](STATE.md). Что делаем — [docs/product/SPEC.md](docs/product/SPEC.md) и [docs/plan/PLAN.md](docs/plan/PLAN.md).
- При расхождении с глобальными правилами и навыками (`~/.gemini`) побеждают правила этого проекта.
