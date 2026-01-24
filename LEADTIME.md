# Lead Time (Cycle Time) — бизнес‑логика расчёта в Jira Metrics Plugin

## 1. Термины и важное уточнение

В текущей реализации плагина метрика, отображаемая на вкладке **"Cycle Time"**, в коде и UI часто называется `leadTime` (например, `histogramData[*].leadTime`).

Фактически это **время нахождения задачи в выбранных колонках доски** (на основании данных Cumulative Flow Diagram / column changes), агрегированное в гистограмму и статистики (mean, percentiles).

В этом документе я использую термин **Lead Time (Cycle Time)** в смысле текущей реализации:

- **Lead Time (Cycle Time) = сумма длительностей пребывания задачи в выбранных колонках**.
- Длительности берутся из истории перемещений задач по колонкам (CFD column changes), а не из Jira issue changelog.

## 2. Источник данных

### 2.1 CFD данные

Основной источник — `cfdData`, загружаемый через Jira API (см. `src/contexts/JiraDataContext.jsx`, `fetchCFDData`).

Ключевые структуры, которые использует расчёт:

- **`cfdData.columns`** — массив колонок (порядок важен), каждая колонка имеет `name`.
- **`cfdData.columnChanges`** — история перемещений задач по колонкам в виде:
  - ключ: `timestamp` (строка/число в мс, используется как время события)
  - значение: список `changes`, где каждый `change` содержит:
    - `key` — ключ задачи (например, `ABC-123`)
    - `columnFrom` — индекс колонки, из которой вышла задача (может отсутствовать)
    - `columnTo` — индекс колонки, в которую вошла задача (может отсутствовать)

### 2.2 Настройки/фильтры пользователя

Часть логики управляется настройками из `GlobalSettingsContext`:

- **`timeframeFrom` / `timeframeTo`** — фильтр по времени (строки `YYYY-MM-DD`).
- **`resolution`** — единица агрегации для гистограммы (`day`, `week`, `two-weeks`, `month`).
- **`selectedColumns`** — список имён колонок, которые включаются в расчёт.
- **`completionCriteria`** — критерий «завершённости» (UI: First / Last / Any), но в текущем хелпере `prepareFilteredTasks` напрямую не используется; отдельная логика есть в `useTasksInLastColumn`.

## 3. Построение «сырой» структуры задач (starts/ends)

Реализовано в `src/hooks/useChartData.js`.

Алгоритм:

1. Создаётся `tasksData: { [issueKey]: task }`.
2. Проходим по всем `(timestamp, changes)` в `cfdData.columnChanges`.
3. Для каждого `change`:
   - если задача встречается впервые — инициализируем:
     - `starts: { [columnIndex]: number[] }`
     - `ends: { [columnIndex]: number[] }`
   - если `change.columnFrom` задан:
     - добавляем `timestamp` в `ends[columnFrom]`
   - если `change.columnTo` задан:
     - добавляем `timestamp` в `starts[columnTo]`

Таким образом, для каждой колонки накапливаются массивы входов (`starts`) и выходов (`ends`).

## 4. Расчёт длительностей по колонкам (durations)

Также реализовано в `src/hooks/useChartData.js`.

Для каждой задачи:

1. Вычисляется `now = Date.now()`.
2. Для каждой колонки, для которой есть `starts[column]`:
   - берём `endTimes = ends[column] || []`
   - для каждого `startTime` по индексу `i`:
     - `endTime = endTimes[i] || now`
     - добавляем `endTime - startTime` к `totalDuration`

### 4.1 Особое правило для последней колонки

Важная бизнес‑оговорка: **последняя колонка не считается как «пребывание», если задача в ней сейчас и нет фактического выхода**.

Код (в `useChartData.js`) делает так:

- Пусть `lastColumnIndexString = String(cfdData.columns.length - 1)`.
- Если обрабатываем колонку `column === lastColumnIndexString` и это **последний вход** (`index === startTimes.length - 1`) и при этом **нет соответствующего `endTimes[index]`**, то:
  - `endTime` принудительно приравнивается к `startTime`,
  - то есть добавляется `0` мс.

Итог: **текущее «незавершённое» нахождение в последней колонке не накапливается в lead time**.

Это сделано, чтобы lead time отражал завершённые/закрытые интервалы, а не «время с момента попадания в Done до сейчас».

## 5. Фильтрация задач по временному окну

Фильтрация реализована в `src/utils/utils.js` и используется через `prepareFilteredTasks`.

JMP предоставляет два режима фильтрации данных: `Activity` и `Completion`.

### 5.1 Режим Activity

Задача включается в расчёт, если она была активна (присутствовала или двигалась) в любой из выбранных колонок в течение временного промежутка.

Механика (в `prepareFilteredTasks`):

- Для каждой выбранной колонки берём интервалы пребывания:
  - `startTimes = task.starts[columnIndex] || []`
  - `endTimes = task.ends[columnIndex] || []`
- Задача включается, если найдётся пересечение любого интервала пребывания с `[timeframeFrom, timeframeTo]`.

Примечание: если нет `endTimes[i]`, считается, что пребывание тянется до конца выбранного интервала.

### 5.2 Режим Completion

Задача включается в расчёт, если она попала хотя бы в одну из `Completion Columns` в течение периода.

Логика:

- Задача должна попасть хотя бы в одну `Completion Column` в течение периода.
- Используется самая поздняя дата попадания в любую из `Completion Columns`.
- Задачи, которые после этого возвращались в не-completion колонки, исключаются.

## 6. Расчёт Lead Time для задачи

Расчёт реализован в `src/utils/utils.js`:

- `calculateLeadTime(taskDetails, selectedColumnIndices)`

Формула:

- `leadTime_ms = Σ durations[columnIndex]`

где `durations[columnIndex]` — суммарное время пребывания в колонке в миллисекундах.

### 6.1 Важная деталь про индексы

В `prepareFilteredTasks` индексы колонок берутся так:

- `selectedColumnIndices = selectedColumns.map(name => getColumnIndexByName(columns, name))`

`getColumnIndexByName` делает простой `findIndex` по `column.name`.

Если колонка не найдена, вернётся `-1`. В текущем коде это не проверяется явно.

## 7. Агрегация в гистограмму

### 7.1 Подготовка гистограммы

`prepareHistogramArray(filteredTasks, resolution = 'day')`:

1. Для каждой задачи берём её `leadTime` (в миллисекундах).
2. Конвертируем в выбранную единицу (дни/недели/месяцы) функцией:
   - `convertTimeToResolution(milliseconds, resolution)`
   - по умолчанию округляет вверх (`Math.ceil` внутри `millisecondsToTotalDays/weeks/months`).
3. `roundedLeadTime = Math.round(leadTime_in_resolution)`.
4. Если `roundedLeadTime > 0`:
   - увеличиваем счётчик `count` и добавляем ключ задачи в `tasks`.

Формат элементов гистограммы:

```json
{ "leadTime": 5, "count": 12, "tasks": ["ABC-1", "ABC-2"] }
```

### 7.2 Полный диапазон по дням

В UI гистограммы (`src/components/LeadTimeChart/Histogram.jsx`) строится «полный» ряд от 1 до `maxDay`, чтобы отображать дни без задач.

## 8. Статистики (mean, percentiles)

### 8.1 Среднее (mean)

`StatisticsTable.jsx`:

- `mean = (Σ leadTime * count) / (Σ count)`

Здесь `leadTime` уже в единицах гистограммы (например, дни).

### 8.2 Процентили (P50..P100)

`StatisticsTable.jsx` вычисляет процентиль так:

- разворачивает гистограмму в массив значений:
  - `flatMap(data => Array(data.count).fill(data.leadTime))`
- сортирует
- берёт индекс:
  - `ceil(p/100 * N) - 1`

Аналогично в `calculateXPercentile` используется поле `days` (уже «полный ряд») и веса `count`.

## 9. Отбор задач по критерию завершения (completionCriteria)

В UI есть `completionCriteria`: `first | last | any`.

Фактически реализован частный случай в `src/hooks/useTasksInLastColumn.js`:

- если `completionCriteria === 'last'`:
  - берутся только задачи, у которых есть вход в **последнюю активную колонку**:
    - `task.starts[lastActiveColumnIndex]` существует
  - затем пересчитывается `leadTime` как сумма длительностей только по активным колонкам **без последней**:
    - `selectedColumnIndices = activeColumns.slice(0, -1).map(c => c.index)`

То есть смысл: «завершённые» — те, кто дошёл до последней активной колонки, а lead time считается по колонкам до неё.

На текущий момент основной пайплайн `useChartData -> prepareFilteredTasks` не включает этот критерий; если нужно унифицировать — эту логику стоит перенести/добавить в бекенд.

## 10. Что это значит для будущего бэкенда

При переносе логики в сервис (FastAPI) важно сохранить инварианты:

- **Источник истины**: события переходов по колонкам (аналог `cfdData.columnChanges`).
- **Сбор интервалов**: `starts/ends` по индексам колонок.
- **Правило последней колонки**: не учитывать «текущее незавершённое пребывание».
- **Фильтр по времени**: включать задачу, если есть пересечение по любой не‑последней колонке.
- **Lead time**: сумма длительностей по выбранным колонкам.
- **Агрегация**: конвертация в `resolution` + группировка по целому значению.

## 11. Ссылки на код

- **Построение задач/длительностей**: `src/hooks/useChartData.js`
- **Lead time, фильтры, гистограмма, процентили**: `src/utils/utils.js`
- **UI гистограммы/таблиц**: `src/components/LeadTimeChart/*`
- **completionCriteria (last)**: `src/hooks/useTasksInLastColumn.js`
