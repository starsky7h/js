# План миграции на TypeScript для Jira Metrics Plugin

## Обзор проекта

**Текущее состояние:**
- React приложение (36 JSX файлов, 14 JS файлов)
- Использует Material-UI, Highcharts, Recharts
- Контекстная архитектура (GlobalSettings, JiraData, ChartData)
- Сервисы для работы с Jira API
- Утилиты для обработки данных

**Ключевые зависимости:**
- React 18.2.0
- TypeScript еще не установлен
- ESLint + Prettier настроены

## Этап 1: Подготовка инфраструктуры (1-2 дня)

### 1.1 Установка TypeScript и зависимостей

```bash
npm install --save-dev typescript @types/react @types/react-dom @types/node
npm install --save-dev @types/d3-scale-chromatic @types/papaparse
npm install --save-dev @typescript-eslint/parser @typescript-eslint/eslint-plugin
```

### 1.2 Настройка TypeScript конфигурации

Создать файл `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "es5",
    "lib": ["dom", "dom.iterable", "es6"],
    "allowJs": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true,
    "strict": true,
    "forceConsistentCasingInFileNames": true,
    "noFallthroughCasesInSwitch": true,
    "module": "esnext",
    "moduleResolution": "node",
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "baseUrl": "src",
    "paths": {
      "@/*": ["*"],
      "@/components/*": ["components/*"],
      "@/utils/*": ["utils/*"],
      "@/types/*": ["types/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "build"]
}
```

### 1.3 Обновление ESLint конфигурации

Обновить `.eslintrc.json`:

```json
{
  "extends": [
    "react-app",
    "react-app/jest",
    "@typescript-eslint/recommended"
  ],
  "parser": "@typescript-eslint/parser",
  "plugins": ["@typescript-eslint"],
  "rules": {
    "@typescript-eslint/no-unused-vars": "error",
    "@typescript-eslint/explicit-function-return-type": "off",
    "@typescript-eslint/explicit-module-boundary-types": "off"
  }
}
```

### 1.4 Обновление скриптов в package.json

```json
{
  "scripts": {
    "start": "react-scripts start",
    "build": "react-scripts build",
    "test": "react-scripts test",
    "eject": "react-scripts eject",
    "lint": "eslint ./src --ext .js,.jsx,.ts,.tsx",
    "type-check": "tsc --noEmit"
  }
}
```

## Этап 2: Создание типов и интерфейсов (2-3 дня)

### 2.1 Базовые типы

Создать файл `src/types/index.ts`:

```typescript
// Jira конфигурация
export interface JiraConfig {
  baseUrl: string;
  serverType: 'cloud' | 'server';
  username: string;
  apiToken?: string;
  password?: string;
}

// Задача
export interface Task {
  key: string;
  durations: number[];
  starts: number[][];
  ends: number[][];
  leadTime?: number;
}

// Колонка
export interface Column {
  id: string;
  name: string;
  index?: number;
}

// Настройки приложения
export interface GlobalSettings {
  dateFormat: 'default' | 'hours' | 'days' | 'weeks' | 'timestamp';
  selectedTimeframe: string;
  timeframeFrom: string;
  timeframeTo: string;
  resolution: 'day' | 'week' | 'two-weeks' | 'month';
  selectedColumns: string[];
  filters: string[];
  activeSwimlanes: string[];
  percentileSelections: number[];
  filteringMode: 'activity' | 'completion';
  completionColumns: string[];
  dataSourceOrigin: 'server' | 'import';
}

// Данные для CFD диаграммы
export interface CFDData {
  columns: Column[];
  tasks: Record<string, Task>;
}

// Данные для гистограммы
export interface HistogramData {
  leadTime: number;
  count: number;
  tasks: string[];
}

// API типы
export interface JiraBoard {
  id: number;
  name: string;
  type: string;
}

export interface JiraProject {
  key: string;
  name: string;
  id: string;
}

export interface ApiResponse<T> {
  data: T;
  error?: string;
}
```

### 2.2 Типы для контекстов

Создать файлы типов для контекстов:

```typescript
// src/types/contexts.ts
export interface GlobalSettingsContextType {
  // Все состояния и методы из GlobalSettingsContext
  dateFormat: string;
  setDateFormat: (value: string) => void;
  selectedTimeframe: string;
  setSelectedTimeframe: (value: string) => void;
  // ... остальные свойства
}

export interface JiraDataContextType {
  cfdData: CFDData;
  boardConfig: any;
  isLoading: boolean;
  error: string | null;
  // ... остальные свойства
}

export interface ChartDataContextType {
  displayedTasks: Record<string, Task>;
  selectedColumns: string[];
  filteredTasks: Record<string, Task>;
  // ... остальные свойства
}
```

## Этап 3: Миграция утилит и сервисов (3-4 дня)

### 3.1 Порядок миграции утилит

1. **src/utils/utils.js** → **src/utils/utils.ts**
   - Добавить типы для всех функций
   - Типизировать параметры и возвращаемые значения
   - Использовать интерфейсы из `src/types/index.ts`

2. **src/utils/logger.js** → **src/utils/logger.ts**
   - Простая миграция, в основном логирование

3. **src/utils/google-analytics.js** → **src/utils/google-analytics.ts**
   - Добавить типы для функций аналитики

### 3.2 Миграция сервисов

1. **src/services/storageService.js** → **src/services/storageService.ts**
   - Типизировать методы сохранения/загрузки
   - Использовать интерфейс `JiraConfig`

2. **src/services/jiraAPI.js** → **src/services/jiraAPI.ts**
   - Самая сложная миграция
   - Добавить типы для всех API функций
   - Типизировать запросы и ответы
   - Использовать `JiraBoard`, `JiraProject` типы

### 3.3 Миграция конфигурации

1. **src/config/constants.js** → **src/config/constants.ts**
   - Константы с типами

2. **src/config/jiraConfig.js** → **src/config/jiraConfig.ts**
   - Использовать интерфейс `JiraConfig`

## Этап 4: Миграция хуков (2-3 дня)

### 4.1 Порядок миграции хуков (от простых к сложным)

1. **src/hooks/useTasksInLastColumn.js** → **src/hooks/useTasksInLastColumn.ts**
2. **src/hooks/useWipData.js** → **src/hooks/useWipData.ts**
3. **src/hooks/usePercentileData.js** → **src/hooks/usePercentileData.ts**
4. **src/hooks/useColumnPercentiles.js** → **src/hooks/useColumnPercentiles.ts**
5. **src/hooks/useAgingData.js** → **src/hooks/useAgingData.ts**
6. **src/hooks/useChartData.js** → **src/hooks/useChartData.ts**

### 4.2 Рекомендации по миграции хуков

- Использовать `React.FC` для функциональных компонентов
- Типизировать параметры хуков
- Использовать интерфейсы из `src/types/index.ts`
- Добавлять возвращаемые типы для сложных объектов

## Этап 5: Миграция контекстов (2-3 дня)

### 5.1 Порядок миграции контекстов

1. **src/contexts/GlobalSettingsContext.jsx** → **src/contexts/GlobalSettingsContext.tsx**
   - Использовать `GlobalSettingsContextType`
   - Типизировать `createContext` и `useContext`

2. **src/contexts/JiraDataContext.jsx** → **src/contexts/JiraDataContext.tsx**
   - Использовать `JiraDataContextType`
   - Типизировать состояния и методы

3. **src/contexts/ChartDataContext.jsx** → **src/contexts/ChartDataContext.tsx**
   - Использовать `ChartDataContextType`
   - Типизировать сложные объекты данных

### 5.2 Пример миграции контекста

```typescript
// До
const GlobalSettingsContext = createContext();

// После
const GlobalSettingsContext = createContext<GlobalSettingsContextType | undefined>(undefined);

export const useGlobalSettings = (): GlobalSettingsContextType => {
  const context = useContext(GlobalSettingsContext);
  if (!context) {
    throw new Error('useGlobalSettings must be used within GlobalSettingsProvider');
  }
  return context;
};
```

## Этап 6: Миграция компонентов (4-5 дней)

### 6.1 Порядок миграции компонентов (от листьев к корню)

#### Простые компоненты (1 день):
- **src/components/FullScreenLoader.jsx** → **src/components/FullScreenLoader.tsx**
- **src/components/ExportDataButton.jsx** → **src/components/ExportDataButton.tsx**
- **src/components/FilterButton.jsx** → **src/components/FilterButton.tsx**

#### Компоненты фильтров (1 день):
- **src/components/Filters/** (все файлы)
- **src/components/BoardSelector.jsx** → **src/components/BoardSelector.tsx**
- **src/components/ProjectSelector.jsx** → **src/components/ProjectSelector.tsx**

#### Чарты и визуализация (1.5 дня):
- **src/components/LeadTimeChart/** (все файлы)
- **src/components/AgingChart/** (все файлы)
- **src/components/ControlChart.jsx** → **src/components/ControlChart.tsx**
- **src/components/CumulativeDiagram.jsx** → **src/components/CumulativeDiagram.tsx**
- **src/components/PredictabilityChart.jsx** → **src/components/PredictabilityChart.tsx**

#### Таблицы и сложные компоненты (1.5 дня):
- **src/components/TasksTable/** (все файлы)
- **src/components/TaskDetailsDialog.jsx** → **src/components/TaskDetailsDialog.tsx**
- **src/components/ImportDataInput.jsx** → **src/components/ImportDataInput.tsx**
- **src/components/JiraConnectionForm.jsx** → **src/components/JiraConnectionForm.tsx**

#### Страницы (0.5 дня):
- **src/pages/SetupPage.jsx** → **src/pages/SetupPage.tsx**
- **src/pages/MainPage.jsx** → **src/pages/MainPage.tsx**

#### Корневые компоненты (0.5 дня):
- **src/App.jsx** → **src/App.tsx**
- **src/index.jsx** → **src/index.tsx**

### 6.2 Рекомендации по миграции компонентов

```typescript
// До
function TasksTable() {
  const { dateFormat, setDateFormat } = useGlobalSettings();
  // ...
}

// После
const TasksTable: React.FC = () => {
  const { dateFormat, setDateFormat } = useGlobalSettings();
  // ...
};

// Или с пропсами
interface TasksTableProps {
  initialData?: Task[];
}

const TasksTable: React.FC<TasksTableProps> = ({ initialData = [] }) => {
  // ...
};
```

## Этап 7: Финализация и оптимизация (1-2 дня)

### 7.1 Включение строгого режима

Постепенно включать строгие правила в `tsconfig.json`:

```json
{
  "compilerOptions": {
    "strict": true,
    "noImplicitAny": true,
    "strictNullChecks": true,
    "strictFunctionTypes": true,
    "noImplicitReturns": true,
    "noImplicitThis": true
  }
}
```

### 7.2 Оптимизация импортов

- Использовать path mapping (`@/components`, `@/utils`)
- Организовать импорты в логическом порядке
- Удалить неиспользуемые импорты

### 7.3 Тестирование и валидация

- Запустить `npm run type-check`
- Проверить все компоненты на работоспособность
- Убедиться что все типы корректны

## Стратегия постепенной миграции

### Шаг 1: Подготовка
- Установить TypeScript с `allowJs: true`
- Создать базовые типы
- Настроить ESLint

### Шаг 2: Пошаговая миграция
- Мигрировать файлы по одному
- Не нарушать работоспособность приложения
- Использовать `// @ts-check` для JS файлов временно

### Шаг 3: Усиление типизации
- Постепенно включать строгие правила
- Исправлять ошибки по мере появления
- Оптимизировать типы

## Оценка сроков и ресурсов

| Этап | Дней | Сложность | Риски |
|------|------|-----------|-------|
| Этап 1: Инфраструктура | 1-2 | Низкая | Минимальные |
| Этап 2: Типы | 2-3 | Средняя | Неполные типы |
| Этап 3: Утилиты/Сервисы | 3-4 | Средняя | Сложные API типы |
| Этап 4: Хуки | 2-3 | Средняя | Зависимости между хуками |
| Этап 5: Контексты | 2-3 | Высокая | Сложные состояния |
| Этап 6: Компоненты | 4-5 | Высокая | Много компонентов |
| Этап 7: Финализация | 1-2 | Низкая | Строгие правила |
| **Итого** | **15-22** | **Средняя-Высокая** | **Управляемые** |

## Рекомендуемый темп работы

- **2-3 файла в день** для утилит и сервисов
- **1-2 компонента в день** для сложных компонентов
- **Регулярные коммиты** после каждого успешно мигрированного файла
- **Тестирование** после каждого этапа

## Преимущества миграции

1. **Типовая безопасность:** Меньше runtime ошибок
2. **Лучшая документация:** Типы как документация
3. **Улучшенная IDE поддержка:** Autocomplete, рефакторинг
4. **Качество кода:** Более строгие проверки
5. **Поддерживаемость:** Легче поддерживать и расширять

## Возможные проблемы и решения

### Проблема: Сложные типы для Jira API
**Решение:** Создавать частичные типы, постепенно расширять

### Проблема: Библиотеки без типов
**Решение:** Использовать `declare module` или создавать типы вручную

### Проблема: Время миграции
**Решение:** Постепенная миграция без нарушения функциональности

### Проблема: Сложные контексты
**Решение:** Разбить на более мелкие типы и интерфейсы

## Checklist завершения

- [ ] Все файлы мигрированы на TypeScript
- [ ] `npm run type-check` выполняется без ошибок
- [ ] Все тесты проходят
- [ ] Приложение работает корректно
- [ ] ESLint настроен для TypeScript
- [ ] Документация обновлена
- [ ] Команда обучена основам TypeScript

---

*Документ создан: 24 января 2026*
*Автор: AI Assistant*
*Версия: 1.0*
