<div align="center">

<img src="docs/assets/logo.svg" width="120" alt="aoi-starter">

# aoi-starter-project-template

**Шаблон проекта, в котором ИИ-агенты работают по регламенту, а каждое их заявление проверяется.**<br>
Оркестратор раздаёт подзадачи тестеру и сборщику и принимает их работу только после проверки AOI.

![status](https://img.shields.io/badge/%D1%81%D1%82%D0%B0%D1%82%D1%83%D1%81-%D0%B2_%D1%80%D0%B0%D0%B7%D1%80%D0%B0%D0%B1%D0%BE%D1%82%D0%BA%D0%B5-orange)
![Antigravity](https://img.shields.io/badge/Google_Antigravity-Orchestrator-4285F4?logo=google&logoColor=white)
[![AOI](https://img.shields.io/badge/%D0%BF%D1%80%D0%BE%D0%B2%D0%B5%D1%80%D0%BA%D0%B0-AOI_%C2%B7_MCP-2EA44F)](https://github.com/ruskillerpro1987/Agent-Observability-Inspector)<br>
![Node.js](https://img.shields.io/badge/%D1%81%D0%BA%D1%80%D0%B8%D0%BF%D1%82%D1%8B-Node.js-339933?logo=nodedotjs&logoColor=white)
![stack](https://img.shields.io/badge/%D1%81%D1%82%D0%B5%D0%BA-TypeScript_%C2%B7_Python_%C2%B7_Rust-555)
![license](https://img.shields.io/badge/%D0%BB%D0%B8%D1%86%D0%B5%D0%BD%D0%B7%D0%B8%D1%8F-MIT-blue)

<table>
<tr>
<td><a href="https://github.com/ruskillerpro1987/Agent-Observability-Inspector"><img src="docs/assets/aoi-logo.svg" width="56" alt="AOI"></a></td>
<td align="left"><sub>🔗 СВЯЗАННЫЙ ПРОЕКТ</sub><br><a href="https://github.com/ruskillerpro1987/Agent-Observability-Inspector"><b>Agent Observability Inspector (AOI)</b></a><br>Инспектор сессий: сверяет отчёт агента с тем, что он делал на самом деле. Шаблон принимает работу сабов через него.</td>
</tr>
</table>

[![AOI — открыть репозиторий](https://img.shields.io/badge/AOI_%E2%80%94_%D0%BE%D1%82%D0%BA%D1%80%D1%8B%D1%82%D1%8C_%D1%80%D0%B5%D0%BF%D0%BE%D0%B7%D0%B8%D1%82%D0%BE%D1%80%D0%B8%D0%B9-1F6FEB?style=for-the-badge&logo=github&logoColor=white)](https://github.com/ruskillerpro1987/Agent-Observability-Inspector)

</div>

---

## Зачем

Агент, который сам пишет задание, тесты и код и сам себя принимает, легко выдаёт желаемое за сделанное. Шаблон разделяет эти роли и делает каждое заявление проверяемым:

- **планку задаёт план** — условия приёмки одобряет человек, оркестратор их не меняет;
- **тесты и код пишут разные агенты** — сборщику тесты трогать нельзя;
- **каждый прогон записывается** в журнал доказательств с номером `RUN-N`;
- **работу сабов принимают через AOI** — MCP-сервер, который сверяет отчёт агента с тем, что он на самом деле делал в сессии.

## Как идёт работа

```mermaid
flowchart LR
    A["Замысел<br/>/grill-me → SPEC.md"] --> B["План<br/>/Plan → PLAN.md<br/>условия приёмки"]
    B -->|человек одобряет| C["Подзадача N.M<br/>новая сессия"]
    subgraph C1 ["Сессия подзадачи · Orchestrator"]
        direction LR
        T["ТЗ<br/>оркестратор"] --> U["Тестер<br/>саб-исполнитель"]
        U --> V{"AOI"}
        V -->|принят| W["Сборщик<br/>саб-исполнитель"]
        W --> X{"AOI"}
        X -->|принят| Y["Отчёт + STATE.md"]
    end
    C --> T
    Y -->|человек одобряет пуш| Z["git push"]
```

1. **Замысел** — `/grill-me`: агент расспрашивает о продукте → `docs/product/SPEC.md`.
2. **План** — `/Plan`: этапы и подзадачи с условиями приёмки («вход → результат») → `docs/plan/PLAN.md`.
3. **Подзадача** — новая сессия в режиме Orchestrator. Человек пишет «Задача 1.2», оркестратор:
   1. шаг 0 — чистое дерево и полный прогон тестов;
   2. пишет ТЗ `docs/tasks/1.2.md`, покрывающее каждое условие приёмки;
   3. саб-тестер пишет тесты и делает красный прогон → приёмка через AOI;
   4. саб-сборщик пишет код, проходит гейты и мутационные проверки, `verify_task` → TASK DONE → приёмка через AOI;
   5. отчёт («Сабы», «Расхождения с AOI», «Не проверялось») и обновление `STATE.md`; пуш — после одобрения человека.

## Как выглядит проверка

<table>
<tr>
<td width="50%" align="center"><b>Аудит сессии: вердикт и сверка заявлений</b></td>
<td width="50%" align="center"><b>Проверка сабов оркестратора</b></td>
</tr>
<tr>
<td>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/audit-dark.png">
  <img src="docs/assets/audit-light.png" alt="Вкладка «Аудит»: вердикт и сверка с отчётом агента">
</picture>
</td>
<td>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/subagents-dark.png">
  <img src="docs/assets/subagents-light.png" alt="Вкладка «Сабы»: что заявил каждый саб и что нашёл AOI">
</picture>
</td>
</tr>
</table>

<sub>Окно AOI на демо-данных. Оркестратор получает то же самое через MCP-инструменты <code>audit_session</code> и <code>check_all_subagents</code>.</sub>

## Структура

```
GEMINI.md            единственный вход в правила проекта
AGENTS.md            ссылка на GEMINI.md
STATE.md             где мы сейчас: подзадача, коммиты, итоги
.agents/rules/       правила, действующие всегда
.agents/skills/      цикл подзадачи, образцы заданий тестеру и сборщику
docs/product/        замысел (SPEC.md)
docs/plan/           план с условиями приёмки (PLAN.md, защищён)
docs/tasks/          ТЗ подзадач
docs/guide/          документация проекта: руководство, как устроено, что делать при сбое
docs/decisions/      принятые решения и причины
scripts/             журнал прогонов, приёмка, мутации, проверка ролей
artifacts/test-evidence/  журнал прогонов (логи в git не попадают)
src/  tests/         код и тесты
```

## Роли и файлы

| Роль | Что может менять |
|---|---|
| orchestrator | `docs/tasks/**`, `STATE.md`, `README.md`, `docs/guide/**`, заготовки с пометкой `CONTRACT-STUB` |
| tester | `tests/**`, `*.test.*`, фикстуры |
| builder | код в `src/**`, кроме тестов; файлы зависимостей — если ТЗ это разрешает |
| только с одобрения человека | `docs/plan/`, `docs/product/`, `.agents/`, `scripts/`, `GEMINI.md`, `AGENTS.md` |

Роль указывается строкой `Role:` в каждом коммите и проверяется скриптом. Подробно — в [решении 0001](docs/decisions/0001-reglament.md).

## Как начать новый проект

1. **Use this template** на GitHub → клонировать.
2. Подключить MCP-сервер AOI в Antigravity — один раз на компьютер, см. [ниже](#подключение-aoi).
3. Сессия «Замысел» (`/grill-me`) → `docs/product/SPEC.md`.
4. Сессия «План» (`/Plan`) → `docs/plan/PLAN.md`; агент сам заполняет раздел «Проект» в `GEMINI.md` и наборы тестов в `scripts/evidence.config.json`. Пока проект не настроен, подзадачи не начинаются.
5. Подзадачи: новая сессия в режиме Orchestrator, промпт «Задача 1.1».

## Подключение AOI

AOI ([Agent-Observability-Inspector](https://github.com/ruskillerpro1987/Agent-Observability-Inspector)) — отдельная программа, а не часть шаблона. Подключается один раз на компьютер и дальше работает во всех проектах.

Как установить и подключить AOI — в его руководствах (одна инструкция, здесь не дублируется):

- [Установка для человека](https://github.com/ruskillerpro1987/Agent-Observability-Inspector/blob/main/docs/guide/install.md) — по шагам, с проверкой после каждого.
- [Установка силами ИИ-агента](https://github.com/ruskillerpro1987/Agent-Observability-Inspector/blob/main/docs/guide/install_agent.md) — дайте эту ссылку агенту в Antigravity, он поставит AOI сам.

> [!WARNING]
> Если инструментов `aoi` нет, правила шаблона запрещают оркестратору принимать работу сабов: он останавливается и сообщает об этом человеку, а не пропускает проверку молча.

## Лицензия

[MIT](LICENSE)
