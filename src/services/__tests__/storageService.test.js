/**
 * Tests for storageService
 */

import { storageService } from '../storageService';
import { STORAGE_KEYS } from '../../config/constants';

describe('storageService', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  describe('saveJiraSelections', () => {
    it('should save only non-sensitive data', () => {
      const selections = {
        baseUrl: 'https://jira.example.com',
        username: 'user@example.com',
        apiToken: 'secret-token',
        password: 'secret-password',
        selectedProject: { id: '123', name: 'Test Project' },
        selectedBoard: { id: '456', name: 'Test Board' },
      };

      storageService.saveJiraSelections(selections);

      const saved = JSON.parse(localStorage.getItem(STORAGE_KEYS.JIRA_CONFIG));
      
      // Should only have non-sensitive fields
      expect(saved).toEqual({
        selectedProject: { id: '123', name: 'Test Project' },
        selectedBoard: { id: '456', name: 'Test Board' },
      });
      
      // Should NOT have sensitive fields
      expect(saved.baseUrl).toBeUndefined();
      expect(saved.username).toBeUndefined();
      expect(saved.apiToken).toBeUndefined();
      expect(saved.password).toBeUndefined();
    });
  });

  describe('migrateJiraConfig', () => {
    it('should remove sensitive credentials from existing config', () => {
      const oldConfig = {
        baseUrl: 'https://jira.example.com',
        username: 'user@example.com',
        apiToken: 'secret-token',
        password: 'secret-password',
        serverType: 'cloud',
        selectedProject: { id: '123', name: 'Test Project' },
        selectedBoard: { id: '456', name: 'Test Board' },
      };

      localStorage.setItem(STORAGE_KEYS.JIRA_CONFIG, JSON.stringify(oldConfig));

      const migrated = storageService.migrateJiraConfig();
      expect(migrated).toBe(true);

      const newConfig = JSON.parse(localStorage.getItem(STORAGE_KEYS.JIRA_CONFIG));
      
      // Should only have non-sensitive fields
      expect(newConfig).toEqual({
        selectedProject: { id: '123', name: 'Test Project' },
        selectedBoard: { id: '456', name: 'Test Board' },
      });
      
      // Should NOT have sensitive fields
      expect(newConfig.baseUrl).toBeUndefined();
      expect(newConfig.username).toBeUndefined();
      expect(newConfig.apiToken).toBeUndefined();
      expect(newConfig.password).toBeUndefined();
      expect(newConfig.serverType).toBeUndefined();
    });

    it('should return false if no migration needed', () => {
      const safeConfig = {
        selectedProject: { id: '123', name: 'Test Project' },
        selectedBoard: { id: '456', name: 'Test Board' },
      };

      localStorage.setItem(STORAGE_KEYS.JIRA_CONFIG, JSON.stringify(safeConfig));

      const migrated = storageService.migrateJiraConfig();
      expect(migrated).toBe(false);
    });

    it('should handle empty localStorage', () => {
      const migrated = storageService.migrateJiraConfig();
      expect(migrated).toBe(false);
    });
  });

  describe('loadJiraConfig', () => {
    it('should load saved config', () => {
      const config = {
        selectedProject: { id: '123', name: 'Test Project' },
        selectedBoard: { id: '456', name: 'Test Board' },
      };

      localStorage.setItem(STORAGE_KEYS.JIRA_CONFIG, JSON.stringify(config));

      const loaded = storageService.loadJiraConfig();
      expect(loaded).toEqual(config);
    });

    it('should return null if no config exists', () => {
      const loaded = storageService.loadJiraConfig();
      expect(loaded).toBeNull();
    });
  });
});
