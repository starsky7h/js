/**
 * Sidebar — боковая навигация с заголовком "Jira Metrics" и вкладками "Отчеты", "Настройки".
 * ТЗ: .kiro/specs/sidebar-navigation (Requirements 1–2, 8).
 * Синхронизация с URL и GlobalSettingsContext (activeTab).
 * Логотип приложения: 2GIS (SVG) с сохранением пропорций.
 * Внизу — кнопка "Выйти" для сброса сессии и перехода на форму авторизации.
 */

import React, { useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import AssessmentIcon from '@mui/icons-material/Assessment';
import SettingsIcon from '@mui/icons-material/Settings';
import LogoutIcon from '@mui/icons-material/Logout';
import { useGlobalSettings } from '../../contexts/GlobalSettingsContext';
import { useAuth } from '../../contexts/AuthContext';
import { APP_ROUTES } from '../../config/constants';
import './Sidebar.css';

const APP_LOGO_SRC = `${process.env.PUBLIC_URL || ''}/logo-sidebar.svg`;

const NAV_ITEMS = [
  { id: 'reports', label: 'Отчеты', path: APP_ROUTES.REPORTS, Icon: AssessmentIcon },
  { id: 'settings', label: 'Настройки', path: APP_ROUTES.SETTINGS, Icon: SettingsIcon },
];

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();
  const { activeTab, setActiveTab } = useGlobalSettings();
  const { logout } = useAuth();

  useEffect(() => {
    if (location.pathname === APP_ROUTES.REPORTS && activeTab !== 'reports') {
      setActiveTab('reports');
    } else if (location.pathname === APP_ROUTES.SETTINGS && activeTab !== 'settings') {
      setActiveTab('settings');
    }
  }, [location.pathname, activeTab, setActiveTab]);

  const handleNavClick = (path, id) => {
    setActiveTab(id);
    navigate(path);
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <aside className="sidebar desktop-only" aria-label="Основная навигация">
      <div className="sidebar-header">
        <img src={APP_LOGO_SRC} alt="" className="sidebar-logo" aria-hidden />
        <span className="sidebar-title">Jira Metrics</span>
      </div>
      <nav className="sidebar-nav">
        {NAV_ITEMS.map(({ id, label, path, Icon }) => {
          const isActive = location.pathname === path || activeTab === id;
          return (
            <button
              type="button"
              key={id}
              className={`sidebar-nav-item ${isActive ? 'active' : ''}`}
              onClick={() => handleNavClick(path, id)}
              aria-current={isActive ? 'page' : undefined}
            >
              <Icon className="sidebar-nav-icon" fontSize="medium" aria-hidden />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>
      <div className="sidebar-footer">
        <button
          type="button"
          className="sidebar-nav-item sidebar-logout"
          onClick={handleLogout}
          aria-label="Выйти"
        >
          <LogoutIcon className="sidebar-nav-icon" fontSize="medium" aria-hidden />
          <span>Выйти</span>
        </button>
      </div>
    </aside>
  );
}
