# План рефакторинга: разделение на клиент-серверную архитектуру

## Обзор архитектуры

### Текущая архитектура (React SPA)
- React приложение с Material-UI
- Вся логика на клиенте
- Прямые запросы к Jira API
- Локальное хранилище настроек

### Новая архитектура (Клиент-Сервер)

**Сервер (Backend):**
- FastAPI + Python
- PostgreSQL для пользователей и настроек
- Вся бизнес-логика и расчеты
- Кеширование (Redis)
- Прокси для Jira API

**Клиент (Frontend):**
- Vue 3 + TypeScript
- Только UI и представление данных
- API взаимодействие с бэкендом
- Современный UI фреймворк

## Этап 1: Проектирование архитектуры (2-3 дня)

### 1.1 Серверная архитектура

```
backend/
├── app/
│   ├── api/
│   │   ├── auth.py          # Аутентификация и регистрация
│   │   ├── users.py         # Управление пользователями
│   │   ├── jira.py          # Jira интеграция
│   │   ├── metrics.py       # Расчет метрик
│   │   └── dashboard.py     # Данные для дашборда
│   ├── core/
│   │   ├── config.py        # Конфигурация
│   │   ├── security.py      # Безопасность
│   │   └── database.py      # Работа с БД
│   ├── models/
│   │   ├── user.py          # Модель пользователя
│   │   ├── jira_config.py   # Настройки Jira
│   │   └── dashboard.py     # Настройки дашбордов
│   ├── services/
│   │   ├── auth_service.py  # Сервис аутентификации
│   │   ├── jira_service.py  # Сервис Jira API
│   │   ├── metrics_service.py # Расчет метрик
│   │   └── cache_service.py # Кеширование
│   └── utils/
│       ├── calculations.py  # Текущие расчеты из utils.js
│       └── helpers.py       # Вспомогательные функции
├── alembic/                 # Миграции БД
├── requirements.txt
└── main.py
```

### 1.2 Клиентская архитектура

```
frontend/
├── src/
│   ├── components/
│   │   ├── common/          # Общие компоненты
│   │   ├── auth/            # Аутентификация
│   │   ├── dashboard/       # Дашборд
│   │   ├── charts/          # Графики
│   │   └── settings/        # Настройки
│   ├── views/
│   │   ├── LoginView.vue
│   │   ├── DashboardView.vue
│   │   └── SettingsView.vue
│   ├── stores/
│   │   ├── auth.ts          # Pinia/Vuex для auth
│   │   ├── dashboard.ts     # Состояние дашборда
│   │   └── settings.ts      # Настройки
│   ├── services/
│   │   ├── api.ts           # API клиент
│   │   ├── auth.ts          # Auth API
│   │   └── dashboard.ts     # Dashboard API
│   ├── types/
│   │   ├── api.ts           # Типы API
│   │   ├── user.ts          # Типы пользователя
│   │   └── metrics.ts       # Типы метрик
│   └── utils/
│       ├── formatters.ts    # Форматирование данных
│       └── validators.ts    # Валидация
├── package.json
└── vite.config.ts
```

## Этап 2: Разработка сервера (5-7 дней)

### 2.1 Настройка FastAPI проекта

**requirements.txt:**
```
fastapi==0.104.1
uvicorn==0.24.0
sqlalchemy==2.0.23
alembic==1.12.1
psycopg2-binary==2.9.9
pydantic==2.5.0
python-jose[cryptography]==3.3.0
passlib[bcrypt]==1.7.4
redis==5.0.1
httpx==0.25.2
python-multipart==0.0.6
```

**main.py:**
```python
from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from app.api import auth, users, jira, metrics, dashboard
from app.core.database import engine
from app.models import user, jira_config

app = FastAPI(title="Jira Metrics API", version="1.0.0")

# CORS для Vue клиента
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Роуты
app.include_router(auth.router, prefix="/api/auth", tags=["auth"])
app.include_router(users.router, prefix="/api/users", tags=["users"])
app.include_router(jira.router, prefix="/api/jira", tags=["jira"])
app.include_router(metrics.router, prefix="/api/metrics", tags=["metrics"])
app.include_router(dashboard.router, prefix="/api/dashboard", tags=["dashboard"])
```

### 2.2 Модели данных

**app/models/user.py:**
```python
from sqlalchemy import Column, Integer, String, DateTime, Boolean
from sqlalchemy.sql import func
from app.core.database import Base

class User(Base):
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    hashed_password = Column(String, nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())
```

**app/models/jira_config.py:**
```python
from sqlalchemy import Column, Integer, String, Text, ForeignKey, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base

class JiraConfig(Base):
    __tablename__ = "jira_configs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    name = Column(String, nullable=False)  # Название конфигурации
    base_url = Column(String, nullable=False)
    server_type = Column(String, nullable=False)  # cloud/server
    username = Column(String, nullable=False)
    api_token = Column(String)  # Для cloud
    password = Column(String)    # Для server
    is_default = Column(Boolean, default=False)
    
    user = relationship("User", back_populates="jira_configs")

class DashboardConfig(Base):
    __tablename__ = "dashboard_configs"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    jira_config_id = Column(Integer, ForeignKey("jira_configs.id"), nullable=False)
    name = Column(String, nullable=False)
    settings = Column(JSON)  # Настройки дашборда
    
    user = relationship("User")
    jira_config = relationship("JiraConfig")
```

### 2.3 API эндпоинты

**app/api/auth.py:**
```python
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import create_access_token, verify_password
from app.models.user import User
from app.schemas.auth import UserCreate, UserResponse, Token

router = APIRouter()

@router.post("/register", response_model=UserResponse)
async def register(user: UserCreate, db: Session = Depends(get_db)):
    # Проверка существующего пользователя
    db_user = db.query(User).filter(User.email == user.email).first()
    if db_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    # Создание пользователя
    hashed_password = get_password_hash(user.password)
    db_user = User(
        email=user.email,
        username=user.username,
        hashed_password=hashed_password
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    return db_user

@router.post("/login", response_model=Token)
async def login(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form_data.username).first()
    if not user or not verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect username or password",
        )
    
    access_token = create_access_token(data={"sub": user.username})
    return {"access_token": access_token, "token_type": "bearer"}
```

**app/api/jira.py:**
```python
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.user import User
from app.services.jira_service import JiraService
from app.schemas.jira import JiraConfigCreate, JiraConfigResponse, BoardResponse

router = APIRouter()

@router.post("/configs", response_model=JiraConfigResponse)
async def create_jira_config(
    config: JiraConfigCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    # Валидация подключения к Jira
    jira_service = JiraService(config)
    try:
        await jira_service.test_connection()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Jira connection failed: {str(e)}")
    
    # Сохранение конфигурации
    db_config = JiraConfig(
        user_id=current_user.id,
        name=config.name,
        base_url=config.base_url,
        server_type=config.server_type,
        username=config.username,
        api_token=config.api_token,
        password=config.password
    )
    db.add(db_config)
    db.commit()
    db.refresh(db_config)
    
    return db_config

@router.get("/boards/{config_id}")
async def get_boards(
    config_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    config = db.query(JiraConfig).filter(
        JiraConfig.id == config_id,
        JiraConfig.user_id == current_user.id
    ).first()
    
    if not config:
        raise HTTPException(status_code=404, detail="Jira config not found")
    
    jira_service = JiraService(config)
    boards = await jira_service.get_boards()
    return boards
```

### 2.4 Сервисы

**app/services/jira_service.py:**
```python
import httpx
from typing import List, Dict, Any
from app.models.jira_config import JiraConfig
from app.utils.calculations import calculate_cfd_data, calculate_metrics

class JiraService:
    def __init__(self, config: JiraConfig):
        self.config = config
        self.base_url = config.base_url
        self.auth = self._get_auth()
    
    def _get_auth(self) -> tuple:
        if self.config.server_type == "cloud":
            return (self.config.username, self.config.api_token)
        else:
            return (self.config.username, self.config.password)
    
    async def test_connection(self) -> bool:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/rest/api/3/myself",
                auth=self.auth
            )
            response.raise_for_status()
            return True
    
    async def get_boards(self) -> List[Dict[str, Any]]:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/rest/agile/1.0/board",
                auth=self.auth
            )
            response.raise_for_status()
            return response.json().get("values", [])
    
    async def get_cfd_data(self, board_id: int, filters: Dict = None) -> Dict[str, Any]:
        # Получение данных из Jira API
        cfd_data = await self._fetch_cfd_data(board_id, filters)
        
        # Расчеты на сервере
        processed_data = calculate_cfd_data(cfd_data)
        
        return processed_data
    
    async def get_metrics_data(self, board_id: int, timeframe: Dict, columns: List[str]) -> Dict[str, Any]:
        # Получение сырых данных
        raw_data = await self._fetch_board_data(board_id, timeframe)
        
        # Все расчеты на сервере
        metrics = calculate_metrics(raw_data, columns, timeframe)
        
        return metrics
```

### 2.5 Миграция расчетов

**app/utils/calculations.py:**
```python
# Миграция всех расчетов из utils.js
from typing import Dict, List, Any
from datetime import datetime, timedelta

def calculate_cfd_data(jira_data: Dict[str, Any]) -> Dict[str, Any]:
    """Расчет данных для Cumulative Flow Diagram"""
    # Логика из текущего React приложения
    pass

def calculate_lead_time_metrics(tasks: List[Dict], columns: List[str]) -> Dict[str, Any]:
    """Расчет метрик lead time"""
    # Логика из useChartData.js
    pass

def calculate_aging_data(tasks: List[Dict], columns: List[str]) -> Dict[str, Any]:
    """Расчет данных для aging chart"""
    # Логика из useAgingData.js
    pass

def calculate_percentiles(values: List[float], percentiles: List[int]) -> Dict[int, float]:
    """Расчет процентилей"""
    # Логика из utils.js
    pass
```

## Этап 3: Разработка клиента (4-5 дней)

### 3.1 Настройка Vue + TypeScript проекта

**package.json:**
```json
{
  "name": "jira-metrics-frontend",
  "version": "1.0.0",
  "dependencies": {
    "vue": "^3.3.8",
    "vue-router": "^4.2.5",
    "pinia": "^2.1.7",
    "axios": "^1.6.2",
    "element-plus": "^2.4.4",
    "@element-plus/icons-vue": "^2.1.0",
    "echarts": "^5.4.3",
    "vue-echarts": "^6.6.1"
  },
  "devDependencies": {
    "@vitejs/plugin-vue": "^4.5.0",
    "typescript": "^5.2.2",
    "vite": "^5.0.0",
    "@types/node": "^20.9.0"
  }
}
```

**vite.config.ts:**
```typescript
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { resolve } from 'path'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': resolve(__dirname, 'src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
```

### 3.2 Типы данных

**src/types/api.ts:**
```typescript
export interface User {
  id: number;
  email: string;
  username: string;
  isActive: boolean;
  createdAt: string;
}

export interface JiraConfig {
  id: number;
  name: string;
  baseUrl: string;
  serverType: 'cloud' | 'server';
  username: string;
  isDefault: boolean;
}

export interface DashboardData {
  cfdData: CFDDData;
  leadTimeMetrics: LeadTimeMetrics;
  agingData: AgingData;
  tasks: Task[];
}

export interface Task {
  key: string;
  leadTime: number;
  durations: number[];
  // ... другие поля
}
```

### 3.3 API клиент

**src/services/api.ts:**
```typescript
import axios, { AxiosInstance, AxiosResponse } from 'axios'
import { useAuthStore } from '@/stores/auth'

class ApiClient {
  private client: AxiosInstance

  constructor() {
    this.client = axios.create({
      baseURL: '/api',
      timeout: 10000,
    })

    this.setupInterceptors()
  }

  private setupInterceptors() {
    // Добавление токена к запросам
    this.client.interceptors.request.use((config) => {
      const token = useAuthStore().token
      if (token) {
        config.headers.Authorization = `Bearer ${token}`
      }
      return config
    })

    // Обработка ошибок
    this.client.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.response?.status === 401) {
          useAuthStore().logout()
        }
        return Promise.reject(error)
      }
    )
  }

  async get<T>(url: string, params?: any): Promise<T> {
    const response = await this.client.get(url, { params })
    return response.data
  }

  async post<T>(url: string, data?: any): Promise<T> {
    const response = await this.client.post(url, data)
    return response.data
  }

  async put<T>(url: string, data?: any): Promise<T> {
    const response = await this.client.put(url, data)
    return response.data
  }

  async delete<T>(url: string): Promise<T> {
    const response = await this.client.delete(url)
    return response.data
  }
}

export const apiClient = new ApiClient()
```

### 3.4 Stores (Pinia)

**src/stores/auth.ts:**
```typescript
import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { apiClient } from '@/services/api'
import type { User } from '@/types/api'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null)
  const token = ref<string | null>(localStorage.getItem('token'))

  const isAuthenticated = computed(() => !!token.value)

  async function login(username: string, password: string) {
    try {
      const formData = new FormData()
      formData.append('username', username)
      formData.append('password', password)

      const response = await apiClient.post('/auth/login', formData)
      
      token.value = response.access_token
      localStorage.setItem('token', response.access_token)
      
      await fetchUser()
    } catch (error) {
      throw error
    }
  }

  async function register(userData: any) {
    try {
      const response = await apiClient.post('/auth/register', userData)
      return response
    } catch (error) {
      throw error
    }
  }

  async function fetchUser() {
    try {
      const userData = await apiClient.get<User>('/users/me')
      user.value = userData
    } catch (error) {
      logout()
    }
  }

  function logout() {
    user.value = null
    token.value = null
    localStorage.removeItem('token')
  }

  return {
    user,
    token,
    isAuthenticated,
    login,
    register,
    fetchUser,
    logout,
  }
})
```

### 3.5 Vue компоненты

**src/views/DashboardView.vue:**
```vue
<template>
  <div class="dashboard">
    <div class="dashboard-header">
      <h1>Jira Metrics Dashboard</h1>
      <el-select v-model="selectedConfig" @change="loadDashboardData">
        <el-option
          v-for="config in jiraConfigs"
          :key="config.id"
          :label="config.name"
          :value="config.id"
        />
      </el-select>
    </div>

    <div class="charts-grid">
      <CFDChart :data="dashboardData.cfdData" />
      <LeadTimeChart :data="dashboardData.leadTimeMetrics" />
      <AgingChart :data="dashboardData.agingData" />
      <TasksTable :tasks="dashboardData.tasks" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useDashboardStore } from '@/stores/dashboard'
import { useAuthStore } from '@/stores/auth'
import CFDChart from '@/components/charts/CFDChart.vue'
import LeadTimeChart from '@/components/charts/LeadTimeChart.vue'
import AgingChart from '@/components/charts/AgingChart.vue'
import TasksTable from '@/components/TasksTable.vue'

const dashboardStore = useDashboardStore()
const authStore = useAuthStore()

const selectedConfig = ref<number>()
const jiraConfigs = ref<any[]>([])
const dashboardData = ref<any>({})

onMounted(async () => {
  await loadJiraConfigs()
})

async function loadJiraConfigs() {
  try {
    const configs = await apiClient.get('/jira/configs')
    jiraConfigs.value = configs
    if (configs.length > 0) {
      selectedConfig.value = configs[0].id
      await loadDashboardData()
    }
  } catch (error) {
    console.error('Failed to load Jira configs:', error)
  }
}

async function loadDashboardData() {
  if (!selectedConfig.value) return
  
  try {
    const data = await apiClient.get(`/dashboard/data/${selectedConfig.value}`)
    dashboardData.value = data
  } catch (error) {
    console.error('Failed to load dashboard data:', error)
  }
}
</script>
```

## Этап 4: Кеширование (1-2 дня)

### 4.1 Redis кеширование

**app/services/cache_service.py:**
```python
import redis
import json
from typing import Any, Optional
from app.core.config import settings

class CacheService:
    def __init__(self):
        self.redis_client = redis.Redis(
            host=settings.REDIS_HOST,
            port=settings.REDIS_PORT,
            decode_responses=True
        )
    
    async def get(self, key: str) -> Optional[Any]:
        data = self.redis_client.get(key)
        if data:
            return json.loads(data)
        return None
    
    async def set(self, key: str, value: Any, ttl: int = 3600) -> None:
        self.redis_client.setex(key, ttl, json.dumps(value))
    
    async def delete(self, key: str) -> None:
        self.redis_client.delete(key)
    
    def generate_cache_key(self, prefix: str, **kwargs) -> str:
        key_parts = [prefix]
        for k, v in sorted(kwargs.items()):
            key_parts.append(f"{k}:{v}")
        return ":".join(key_parts)

cache_service = CacheService()
```

### 4.2 Интеграция кеширования в сервисы

**app/services/jira_service.py:**
```python
from app.services.cache_service import cache_service

class JiraService:
    # ... предыдущий код
    
    async def get_boards(self, force_refresh: bool = False) -> List[Dict[str, Any]]:
        cache_key = cache_service.generate_cache_key(
            "boards", 
            user_id=self.config.user_id,
            config_id=self.config.id
        )
        
        if not force_refresh:
            cached_boards = await cache_service.get(cache_key)
            if cached_boards:
                return cached_boards
        
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{self.base_url}/rest/agile/1.0/board",
                auth=self.auth
            )
            response.raise_for_status()
            boards = response.json().get("values", [])
        
        # Кеширование на 1 час
        await cache_service.set(cache_key, boards, ttl=3600)
        return boards
```

## Этап 5: Деплоймент и инфраструктура (2-3 дня)

### 5.1 Docker конфигурация

**docker-compose.yml:**
```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15
    environment:
      POSTGRES_DB: jira_metrics
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  backend:
    build: ./backend
    ports:
      - "8000:8000"
    environment:
      DATABASE_URL: postgresql://postgres:password@postgres:5432/jira_metrics
      REDIS_URL: redis://redis:6379
    depends_on:
      - postgres
      - redis

  frontend:
    build: ./frontend
    ports:
      - "3000:3000"
    depends_on:
      - backend

volumes:
  postgres_data:
```

**backend/Dockerfile:**
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

**frontend/Dockerfile:**
```dockerfile
FROM node:18-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf

EXPOSE 3000
CMD ["nginx", "-g", "daemon off;"]
```

## Этап 6: Тестирование и документация (2-3 дня)

### 6.1 Тестирование

**Бэкенд тесты:**
```python
# tests/test_jira_service.py
import pytest
from app.services.jira_service import JiraService
from app.models.jira_config import JiraConfig

@pytest.mark.asyncio
async def test_jira_connection():
    config = JiraConfig(
        base_url="https://test.atlassian.net",
        server_type="cloud",
        username="test@example.com",
        api_token="test_token"
    )
    
    service = JiraService(config)
    # Тест подключения
    with pytest.raises(Exception):  # Ожидаем ошибку для тестовых данных
        await service.test_connection()
```

**Фронтенд тесты:**
```typescript
// tests/components/Dashboard.spec.ts
import { mount } from '@vue/test-utils'
import DashboardView from '@/views/DashboardView.vue'

describe('DashboardView', () => {
  it('renders dashboard correctly', () => {
    const wrapper = mount(DashboardView)
    expect(wrapper.find('.dashboard').exists()).toBe(true)
  })
})
```

### 6.2 API документация

FastAPI автоматически генерирует Swagger документацию на `/docs`

## Сравнение архитектур

| Аспект | Текущая (React SPA) | Новая (Клиент-Сервер) |
|--------|-------------------|----------------------|
| **Производительность** | Расчеты на клиенте | Расчеты на сервере |
| **Безопасность** | Токены в localStorage | JWT + HTTP-only cookies |
| **Масштабируемость** | Ограничена | Горизонтальная масштабируемость |
| **Кеширование** | Browser cache | Redis + Browser cache |
| **Разработка** | Fullstack в одном месте | Разделение команд |
| **Поддержка** | Сложно refactor | Легко поддерживать |
| **Тестирование** | Только frontend | Backend + Frontend тесты |

## Преимущества новой архитектуры

1. **Безопасность:** Аутентификация на сервере, токены не доступны в JS
2. **Производительность:** Тяжелые расчеты на сервере, быстрый UI
3. **Масштабируемость:** Легко добавлять новые пользователи и функции
4. **Кеширование:** Redis для данных, уменьшение нагрузки на Jira API
5. **Разделение:** Frontend и backend могут разрабатываться независимо
6. **Типизация:** TypeScript на обеих сторонах
7. **Мониторинг:** Легко добавить логирование и метрики

## Риски и митигация

| Риск | Описание | Митигация |
|------|----------|-----------|
| **Сложность миграции** | Большой объем работы | Постепенная миграция, сохранение работоспособности |
| **Производительность API** | Медленные ответы от Jira | Кеширование, асинхронные запросы |
| **Безопасность данных** | Хранение учетных данных | Шифрование, ограничение доступа |
| **Сложность деплоя** | Множество сервисов | Docker compose, CI/CD |

## Оценка сроков

| Этап | Дней | Команда |
|------|------|---------|
| Этап 1: Архитектура | 2-3 | Architect + Tech Lead |
| Этап 2: Backend | 5-7 | 2 Backend разработчика |
| Этап 3: Frontend | 4-5 | 2 Frontend разработчика |
| Этап 4: Кеширование | 1-2 | Backend разработчик |
| Этап 5: Деплоймент | 2-3 | DevOps + Backend |
| Этап 6: Тестирование | 2-3 | QA + вся команда |
| **Итого** | **16-23** | **4-5 человек** |

## Следующие шаги

1. **Утвердить архитектуру** с командой
2. **Создать репозитории** для backend и frontend
3. **Начать с backend** - модели данных и API
4. **Параллельная разработка** frontend после базовых API
5. **Интеграционное тестирование** перед продакшеном

---

*Документ создан: 24 января 2026*
*Автор: AI Assistant*
*Версия: 1.0*
