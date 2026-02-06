/**
 * MainLayout — layout с боковой навигацией и областью контента.
 * ТЗ: .kiro/specs/sidebar-navigation (Requirements 6). На мобильном: гамбургер + Drawer.
 */

import React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Drawer from '@mui/material/Drawer';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import MenuIcon from '@mui/icons-material/Menu';
import AssessmentIcon from '@mui/icons-material/Assessment';
import SettingsIcon from '@mui/icons-material/Settings';
import { useGlobalSettings } from '../contexts/GlobalSettingsContext';
import { APP_ROUTES } from '../config/constants';
import Sidebar from './Sidebar/Sidebar';
import './Sidebar/Sidebar.css';

const DRAWER_WIDTH = 240;
const NAV_ITEMS = [
  { id: 'reports', label: 'Отчеты', path: APP_ROUTES.REPORTS, Icon: AssessmentIcon },
  { id: 'settings', label: 'Настройки', path: APP_ROUTES.SETTINGS, Icon: SettingsIcon },
];

export default function MainLayout() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const location = useLocation();
  const { isMobileMenuOpen, setIsMobileMenuOpen } = useGlobalSettings();

  const handleMobileNavClick = (path) => {
    navigate(path);
    setIsMobileMenuOpen(false);
  };

  const drawerContent = (
    <List sx={{ width: DRAWER_WIDTH }}>
      {NAV_ITEMS.map(({ id, label, path, Icon }) => (
        <ListItem key={id} disablePadding>
          <ListItemButton
            selected={location.pathname === path}
            onClick={() => handleMobileNavClick(path)}
          >
            <ListItemIcon>
              <Icon />
            </ListItemIcon>
            <ListItemText primary={label} />
          </ListItemButton>
        </ListItem>
      ))}
    </List>
  );

  return (
    <div className="layout-with-sidebar">
      {isMobile ? (
        <>
          <AppBar position="fixed" sx={{ zIndex: (t) => t.zIndex.drawer + 1 }}>
            <Toolbar>
              <IconButton
                color="inherit"
                aria-label="open menu"
                edge="start"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                sx={{ mr: 2 }}
              >
                <MenuIcon />
              </IconButton>
              <Typography variant="h6" noWrap component="div">
                Jira Metrics
              </Typography>
            </Toolbar>
          </AppBar>
          <Drawer
            variant="temporary"
            anchor="left"
            open={isMobileMenuOpen}
            onClose={() => setIsMobileMenuOpen(false)}
            sx={{
              display: { xs: 'block', md: 'none' },
              '& .MuiDrawer-paper': { boxSizing: 'border-box', width: DRAWER_WIDTH },
            }}
            ModalProps={{ keepMounted: true }}
          >
            <Toolbar />
            {drawerContent}
          </Drawer>
          <main className={`main-content-wrap ${isMobile ? 'mobile-with-appbar' : ''}`}>
            <Outlet />
          </main>
        </>
      ) : (
        <>
          <Sidebar />
          <main className="main-content-wrap">
            <Outlet />
          </main>
        </>
      )}
    </div>
  );
}
