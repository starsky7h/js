/**
 * Centralized error and notification message configuration.
 * All user-facing texts for errors, warnings, info, and success alerts.
 * Requirements: Unified error handling - human-readable configurable messages.
 *
 * Structure: { code, severity, title, description, label? }
 * severity: 'error' | 'warning' | 'info' | 'success'
 */

// --- Titles ---
const T_SESSION_EXPIRED = 'Сессия истекла';
const T_NETWORK_ERROR = 'Ошибка сети';
const T_CREDENTIALS_CORRUPTED = 'Данные повреждены';
const T_VALIDATION_REQUIRED = 'Заполните поля';
const T_CONNECTION_FAILED = 'Ошибка подключения';
const T_LOAD_FAILED = 'Ошибка загрузки';
const T_SAVE_FAILED = 'Ошибка сохранения';
const T_DELETE_FAILED = 'Ошибка удаления';
const T_SERVER_ERROR = 'Ошибка сервера';
const T_ACCESS_DENIED = 'Доступ запрещён';
const T_NOT_FOUND = 'Не найдено';
const T_REGISTRATION_ERROR = 'Ошибка регистрации';
const T_LOGIN_ERROR = 'Ошибка входа';
const T_UNKNOWN_ERROR = 'Неизвестная ошибка';
const T_SUCCESS = 'Успешно';
const T_INFO = 'Информация';
const T_WARNING = 'Внимание';

// --- Descriptions ---
const D_LOGIN_AGAIN = 'Пожалуйста, войдите снова';
const D_CHECK_CONNECTION = 'Проверьте подключение к интернету';
const D_RECONFIGURE = 'Настройте подключение заново';
const D_FILL_REQUIRED = 'Все обязательные поля должны быть заполнены';
const D_JIRA_URL_REQUIRED = 'Укажите URL JIRA';
const D_USERNAME_REQUIRED = 'Укажите имя пользователя или email';
const D_API_TOKEN_REQUIRED = 'API Token обязателен для JIRA Cloud';
const D_PASSWORD_REQUIRED = 'Пароль обязателен для JIRA Server';
const D_DECRYPT_FAILED = 'Ошибка расшифровки сохранённых данных. Настройте подключение заново';
const D_TRY_AGAIN = 'Попробуйте ещё раз';
const D_CHECK_CREDENTIALS = 'Проверьте учётные данные';
const D_TRY_OTHER_EMAIL = 'Попробуйте другой email или пароль';
const D_NO_PROJECTS = 'Проекты не найдены. Проверьте права доступа в JIRA';
const D_NO_BOARDS = 'Доски не найдены для этого проекта. Проверьте настройки проекта';
const D_SETTINGS_SAVED = 'Настройки успешно сохранены';
const D_SETTINGS_DELETED = 'Настройки успешно удалены';
const D_JIRA_SETTINGS_SAVED = 'Настройки JIRA сохранены на сервере';

export const ERROR_MESSAGES = {
  UNAUTHORIZED: {
    code: 'UNAUTHORIZED',
    severity: 'error',
    title: T_SESSION_EXPIRED,
    description: D_LOGIN_AGAIN,
    label: 'АВТОРИЗАЦИЯ',
  },
  NETWORK: {
    code: 'NETWORK',
    severity: 'error',
    title: T_NETWORK_ERROR,
    description: D_CHECK_CONNECTION,
    label: 'СЕТЬ',
  },
  NETWORK_TIMEOUT: {
    code: 'NETWORK_TIMEOUT',
    severity: 'error',
    title: T_NETWORK_ERROR,
    description: 'Превышено время ожидания. Попробуйте снова',
    label: 'СЕТЬ',
  },
  CREDENTIALS_CORRUPTED: {
    code: 'CREDENTIALS_CORRUPTED',
    severity: 'error',
    title: T_CREDENTIALS_CORRUPTED,
    description: 'Сохраненные учетные данные повреждены. Пожалуйста, настройте подключение заново.',
    label: 'ДАННЫЕ',
  },
  VALIDATION_REQUIRED: {
    code: 'VALIDATION_REQUIRED',
    severity: 'warning',
    title: T_VALIDATION_REQUIRED,
    description: D_FILL_REQUIRED,
    label: 'ВАЛИДАЦИЯ',
  },
  JIRA_URL_REQUIRED: {
    code: 'JIRA_URL_REQUIRED',
    severity: 'warning',
    title: T_VALIDATION_REQUIRED,
    description: D_JIRA_URL_REQUIRED,
    label: 'ВАЛИДАЦИЯ',
  },
  USERNAME_REQUIRED: {
    code: 'USERNAME_REQUIRED',
    severity: 'warning',
    title: T_VALIDATION_REQUIRED,
    description: D_USERNAME_REQUIRED,
    label: 'ВАЛИДАЦИЯ',
  },
  API_TOKEN_REQUIRED: {
    code: 'API_TOKEN_REQUIRED',
    severity: 'warning',
    title: T_VALIDATION_REQUIRED,
    description: D_API_TOKEN_REQUIRED,
    label: 'ВАЛИДАЦИЯ',
  },
  PASSWORD_REQUIRED: {
    code: 'PASSWORD_REQUIRED',
    severity: 'warning',
    title: T_VALIDATION_REQUIRED,
    description: D_PASSWORD_REQUIRED,
    label: 'ВАЛИДАЦИЯ',
  },
  CONNECTION_TEST_FAILED: {
    code: 'CONNECTION_TEST_FAILED',
    severity: 'error',
    title: T_CONNECTION_FAILED,
    description: 'Не удалось проверить подключение',
    label: 'JIRA',
  },
  CONNECTION_TEST_SUCCESS: {
    code: 'CONNECTION_TEST_SUCCESS',
    severity: 'success',
    title: T_SUCCESS,
    description: 'Соединение с JIRA установлено',
    label: 'JIRA',
  },
  CONNECTION_FAILED: {
    code: 'CONNECTION_FAILED',
    severity: 'error',
    title: T_CONNECTION_FAILED,
    description: 'Не удалось подключиться к JIRA',
    label: 'JIRA',
  },
  LOAD_SETTINGS_FAILED: {
    code: 'LOAD_SETTINGS_FAILED',
    severity: 'error',
    title: T_LOAD_FAILED,
    description: 'Не удалось загрузить настройки',
    label: 'НАСТРОЙКИ',
  },
  SAVE_SETTINGS_FAILED: {
    code: 'SAVE_SETTINGS_FAILED',
    severity: 'error',
    title: T_SAVE_FAILED,
    description: 'Ошибка сохранения настроек',
    label: 'НАСТРОЙКИ',
  },
  DELETE_SETTINGS_FAILED: {
    code: 'DELETE_SETTINGS_FAILED',
    severity: 'error',
    title: T_DELETE_FAILED,
    description: 'Ошибка удаления настроек',
    label: 'НАСТРОЙКИ',
  },
  LOAD_PROJECTS_FAILED: {
    code: 'LOAD_PROJECTS_FAILED',
    severity: 'error',
    title: T_LOAD_FAILED,
    description: 'Не удалось загрузить проекты',
    label: 'JIRA',
  },
  LOAD_BOARDS_FAILED: {
    code: 'LOAD_BOARDS_FAILED',
    severity: 'error',
    title: T_LOAD_FAILED,
    description: 'Не удалось загрузить доски',
    label: 'JIRA',
  },
  FORBIDDEN: {
    code: 'FORBIDDEN',
    severity: 'error',
    title: T_ACCESS_DENIED,
    description: D_CHECK_CREDENTIALS,
    label: 'ДОСТУП',
  },
  NOT_FOUND: {
    code: 'NOT_FOUND',
    severity: 'error',
    title: T_NOT_FOUND,
    description: 'Запрашиваемый ресурс не найден',
    label: '404',
  },
  SERVER_ERROR: {
    code: 'SERVER_ERROR',
    severity: 'error',
    title: T_SERVER_ERROR,
    description: D_TRY_AGAIN,
    label: 'СЕРВЕР',
  },
  REGISTRATION_FAILED: {
    code: 'REGISTRATION_FAILED',
    severity: 'error',
    title: T_REGISTRATION_ERROR,
    description: D_TRY_OTHER_EMAIL,
    label: 'РЕГИСТРАЦИЯ',
  },
  LOGIN_FAILED: {
    code: 'LOGIN_FAILED',
    severity: 'error',
    title: T_LOGIN_ERROR,
    description: D_CHECK_CREDENTIALS,
    label: 'ВХОД',
  },
  JIRA_UNEXPECTED_RESPONSE: {
    code: 'JIRA_UNEXPECTED_RESPONSE',
    severity: 'error',
    title: 'Некорректный ответ JIRA',
    description: 'Проверьте VPN, базовый URL и права доступа',
    label: 'JIRA',
  },
  UNKNOWN: {
    code: 'UNKNOWN',
    severity: 'error',
    title: T_UNKNOWN_ERROR,
    description: D_TRY_AGAIN,
    label: 'ОШИБКА',
  },
  // Success
  SETTINGS_SAVED: {
    code: 'SETTINGS_SAVED',
    severity: 'success',
    title: T_SUCCESS,
    description: D_SETTINGS_SAVED,
    label: 'OK',
  },
  SETTINGS_DELETED: {
    code: 'SETTINGS_DELETED',
    severity: 'success',
    title: T_SUCCESS,
    description: D_SETTINGS_DELETED,
    label: 'OK',
  },
  JIRA_SETTINGS_SAVED: {
    code: 'JIRA_SETTINGS_SAVED',
    severity: 'success',
    title: T_SUCCESS,
    description: D_JIRA_SETTINGS_SAVED,
    label: 'OK',
  },
  // Info
  NO_PROJECTS: {
    code: 'NO_PROJECTS',
    severity: 'info',
    title: T_INFO,
    description: D_NO_PROJECTS,
  },
  NO_BOARDS: {
    code: 'NO_BOARDS',
    severity: 'info',
    title: T_INFO,
    description: D_NO_BOARDS,
  },
  NO_SEARCH_MATCH: {
    code: 'NO_SEARCH_MATCH',
    severity: 'info',
    title: T_INFO,
    description: 'Нет результатов по вашему запросу',
  },
};
