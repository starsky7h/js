/**
 * API Client Service
 * 
 * Centralized HTTP client for backend communication.
 * Handles JWT token authentication, error handling, and request/response processing.
 * 
 * Based on React and fetch API best practices from Context7 documentation.
 * 
 * Requirements: 3.5, 5.5, 8.1, 8.2, 8.3, 8.4, 8.5
 */

import tokenStorage from './tokenStorage';
import { getToken, setToken as storeToken, removeToken } from './tokenStorage';

// Custom error classes for different HTTP error types
export class APIError extends Error {
  constructor(message, status, data) {
    super(message);
    this.name = 'APIError';
    this.status = status;
    this.data = data;
  }
}

export class UnauthorizedError extends APIError {
  constructor(message, data) {
    super(message, 401, data);
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends APIError {
  constructor(message, data) {
    super(message, 403, data);
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends APIError {
  constructor(message, data) {
    super(message, 404, data);
    this.name = 'NotFoundError';
  }
}

export class ServerError extends APIError {
  constructor(message, data) {
    super(message, 500, data);
    this.name = 'ServerError';
  }
}

export class NetworkError extends Error {
  constructor(message) {
    super(message);
    this.name = 'NetworkError';
  }
}

/**
 * API Client class for making HTTP requests to the backend
 */
class APIClient {
  constructor(baseURL) {
    this.baseURL = baseURL || process.env.REACT_APP_API_BASE_URL || 'http://localhost:8000';
    this.token = null;
    this.timeout = 30000; // 30 seconds default timeout
  }

  /**
   * Set JWT token for authentication
   * @param {string} token - JWT token
   */
  setToken(token) {
    this.token = token;
    storeToken(token);
  }

  /**
   * Clear JWT token
   */
  clearToken() {
    this.token = null;
    removeToken();
  }

  /**
   * Get authorization headers
   * @returns {object} Headers object with Authorization
   */
  getAuthHeaders() {
    const token = this.token || getToken();
    if (!token) {
      return {};
    }
    return {
      Authorization: `Bearer ${token}`,
    };
  }

  /**
   * Handle HTTP response
   * @param {Response} response - Fetch response object
   * @returns {Promise<any>} Parsed response data
   * @throws {APIError} For HTTP errors
   */
  async handleResponse(response) {
    // Parse response body once
    let data = null;
    try {
      data = await response.json();
    } catch (e) {
      // Response might not be JSON or empty
      data = null;
    }

    if (!response.ok) {
      const errorMessage = data?.detail || data?.message || response.statusText || 'Request failed';

      switch (response.status) {
        case 401:
          // Unauthorized - could be expired token
          console.log('401 Unauthorized - token may be expired');
          this.clearToken();
          throw new UnauthorizedError(errorMessage, data);
        case 403:
          // Forbidden
          throw new ForbiddenError(errorMessage, data);
        case 404:
          // Not found
          throw new NotFoundError(errorMessage, data);
        case 422:
          // Unprocessable Entity - validation or decryption error
          throw new APIError(errorMessage, 422, data);
        case 500:
          // Server error
          throw new ServerError('Server error occurred', data);
        default:
          throw new APIError(errorMessage, response.status, data);
      }
    }

    // Return parsed data for successful response
    return data;
  }

  /**
   * Make HTTP request with timeout and error handling
   * @param {string} url - Request URL
   * @param {object} options - Fetch options
   * @param {boolean} isRetry - Whether this is a retry after token refresh
   * @returns {Promise<any>} Response data
   * @throws {NetworkError|APIError} For network or HTTP errors
   */
  async makeRequest(url, options = {}, isRetry = false) {
    // Log request details for debugging
    console.log('API Request:', {
      url,
      method: options.method || 'GET',
      hasAuthHeader: options.headers?.Authorization ? 'yes' : 'no',
      authHeaderPreview: options.headers?.Authorization ? 
        options.headers.Authorization.substring(0, 20) + '...' : 'none',
      isRetry
    });

    // Create abort controller for timeout
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);
      
      // Handle 401 with automatic token refresh
      if (response.status === 401 && !isRetry) {
        console.log('Got 401, attempting to refresh token...');
        
        try {
          // Try to refresh the token
          await this.refreshAccessToken();
          
          // Retry the original request with new token
          const newOptions = {
            ...options,
            headers: {
              ...options.headers,
              ...this.getAuthHeaders(),
            },
          };
          
          console.log('Retrying request with refreshed token');
          return await this.makeRequest(url, newOptions, true);
        } catch (refreshError) {
          console.error('Token refresh failed:', refreshError);
          // If refresh fails, proceed with normal 401 handling
        }
      }
      
      return await this.handleResponse(response);
    } catch (error) {
      clearTimeout(timeoutId);

      // Handle abort/timeout
      if (error.name === 'AbortError') {
        throw new NetworkError('Request timeout - please try again');
      }

      // Handle network errors
      if (error instanceof TypeError) {
        throw new NetworkError('Unable to connect to server - please check your connection');
      }

      // Re-throw API errors
      if (error instanceof APIError) {
        throw error;
      }

      // Unknown error
      throw new NetworkError('An unexpected error occurred');
    }
  }

  /**
   * User login
   * @param {string} email - User email (used as username)
   * @param {string} password - Password
   * @returns {Promise<object>} Auth response with token and user info
   */
  async login(email, password) {
    const url = `${this.baseURL}/api/auth/login`;
    
    // Backend expects JSON with email and password
    const response = await this.makeRequest(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    console.log('Login response:', response);

    // Check if response is valid
    if (!response || !response.access_token) {
      console.error('Invalid login response:', response);
      throw new APIError('Invalid login response from server', 500, response);
    }

    // Store both tokens
    this.setToken(response.access_token);
    if (response.refresh_token) {
      tokenStorage.setRefreshToken(response.refresh_token);
    }

    // Extract user info from token since backend doesn't return it
    const userInfo = this.getUserFromToken(response.access_token);
    console.log('User info from token:', userInfo);

    return {
      access_token: response.access_token,
      refresh_token: response.refresh_token,
      token_type: response.token_type || 'bearer',
      user: userInfo,
    };
  }

  /**
   * Get user info from JWT token
   * @param {string} token - JWT token
   * @returns {object|null} User info
   */
  getUserFromToken(token) {
    console.log('getUserFromToken - input token:', token);
    try {
      if (!token) {
        console.error('getUserFromToken - token is null or undefined');
        return null;
      }
      
      const parts = token.split('.');
      console.log('getUserFromToken - token parts:', parts.length);
      
      if (parts.length !== 3) {
        console.error('getUserFromToken - invalid token format, parts:', parts.length);
        return null;
      }
      
      const payload = parts[1];
      const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split('')
          .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
          .join('')
      );
      
      console.log('getUserFromToken - decoded payload:', jsonPayload);
      const decoded = JSON.parse(jsonPayload);
      console.log('getUserFromToken - parsed payload:', decoded);
      
      const userInfo = {
        id: decoded.sub,
        email: decoded.email || 'unknown',
        username: decoded.email?.split('@')[0] || 'user',
      };
      
      console.log('getUserFromToken - returning user info:', userInfo);
      return userInfo;
    } catch (error) {
      console.error('getUserFromToken - Failed to decode token:', error);
      return null;
    }
  }

  /**
   * User registration
   * @param {string} email - Email
   * @param {string} password - Password
   * @returns {Promise<object>} Registration response
   */
  async register(email, password) {
    const url = `${this.baseURL}/api/auth/register`;

    const response = await this.makeRequest(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });

    return response;
  }

  /**
   * Refresh access token using refresh token
   * @returns {Promise<string>} New access token
   */
  async refreshAccessToken() {
    const refreshToken = tokenStorage.getRefreshToken();
    
    if (!refreshToken) {
      throw new UnauthorizedError('No refresh token available');
    }

    const url = `${this.baseURL}/api/auth/refresh`;

    try {
      const response = await this.makeRequest(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (response && response.access_token) {
        // Store new access token
        this.setToken(response.access_token);
        console.log('Access token refreshed successfully');
        return response.access_token;
      }

      throw new UnauthorizedError('Invalid refresh response');
    } catch (error) {
      // If refresh fails, clear all tokens
      console.error('Failed to refresh token:', error);
      this.clearToken();
      throw error;
    }
  }

  /**
   * Get user's JIRA settings
   * @returns {Promise<object>} JIRA settings
   */
  async getSettings() {
    const url = `${this.baseURL}/api/settings`;

    const response = await this.makeRequest(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
    });

    return response;
  }

  /**
   * Create new JIRA settings
   * @param {object} settings - JIRA settings
   * @returns {Promise<object>} Created settings
   */
  async createSettings(settings) {
    const url = `${this.baseURL}/api/settings`;

    const response = await this.makeRequest(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
      body: JSON.stringify(settings),
    });

    return response;
  }

  /**
   * Update existing JIRA settings for the current user.
   * Backend uses PUT /api/settings (user from JWT); id is not used in URL.
   * @param {number} [id] - Optional settings ID (legacy, ignored)
   * @param {object} settings - Updated settings (or pass settings as first arg)
   * @returns {Promise<object>} Updated settings
   */
  async updateSettings(id, settings) {
    const payload = typeof id === 'object' && id !== null && settings === undefined ? id : settings;
    const url = `${this.baseURL}/api/settings`;

    const response = await this.makeRequest(url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
      body: JSON.stringify(payload),
    });

    return response;
  }

  /**
   * Delete JIRA settings
   * @param {number} id - Settings ID
   * @returns {Promise<void>}
   */
  async deleteSettings(id) {
    const url = `${this.baseURL}/api/settings/${id}`;

    await this.makeRequest(url, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
    });
  }

  /**
   * Get user's selected project and board
   * @returns {Promise<object>} Project and board selection
   */
  async getProjectBoard() {
    const url = `${this.baseURL}/api/settings/project-board`;

    const response = await this.makeRequest(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
    });

    return response;
  }

  /**
   * Save or update user's selected project and board
   * @param {object} data - Project and board data
   * @returns {Promise<object>} Saved project and board
   */
  async saveProjectBoard(data) {
    const url = `${this.baseURL}/api/settings/project-board`;

    const response = await this.makeRequest(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
      body: JSON.stringify(data),
    });

    return response;
  }

  /**
   * Delete user's project and board selection
   * @returns {Promise<void>}
   */
  async deleteProjectBoard() {
    const url = `${this.baseURL}/api/settings/project-board`;

    await this.makeRequest(url, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
    });
  }

  /**
   * Get Jira boards for current user's settings.
   * Mirrors direct Jira /rest/agile/1.0/board response shape.
   *
   * @returns {Promise<object>} Jira boards payload
   */
  async getJiraBoards() {
    const url = `${this.baseURL}/api/jira/boards`;

    const response = await this.makeRequest(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
    });

    return response;
  }

  /**
   * Get Jira projects for current user's settings.
   * Response structure is what Jira returns from the first successful endpoint.
   *
   * @returns {Promise<object|Array>} Jira projects payload
   */
  async getJiraProjects() {
    const url = `${this.baseURL}/api/jira/projects`;

    const response = await this.makeRequest(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
    });

    return response;
  }

  /**
   * Get Jira boards for specific project.
   *
   * @param {string} projectKey - Jira project key or id
   * @returns {Promise<object>} Jira project boards payload
   */
  async getJiraProjectBoards(projectKey) {
    const url = `${this.baseURL}/api/jira/projects/${encodeURIComponent(projectKey)}/boards`;

    const response = await this.makeRequest(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
    });

    return response;
  }

  /**
   * Get Jira edit model configuration for a given board (rapidViewId).
   * Response mirrors /rest/greenhopper/1.0/rapidviewconfig/editmodel.json.
   *
   * @param {string|number} boardId - Jira board / rapidView id
   * @returns {Promise<object>} Edit model config payload
   */
  async getJiraEditModelConfig(boardId) {
    const url = `${this.baseURL}/api/jira/boards/${encodeURIComponent(boardId)}/edit-model`;

    const response = await this.makeRequest(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
    });

    return response;
  }

  /**
   * Get Jira board configuration for a given board (rapidViewId).
   *
   * @param {string|number} boardId - Jira board / rapidView id
   * @returns {Promise<object>} Board configuration payload
   */
  async getJiraBoardConfig(boardId) {
    const url = `${this.baseURL}/api/jira/boards/${encodeURIComponent(boardId)}/config`;

    const response = await this.makeRequest(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
    });

    return response;
  }

  /**
   * Get Jira CFD data for a board.
   * Params mirror existing frontend expectations (swimlane/column/quickFilter ids).
   *
   * @param {object} params
   * @param {string|number} params.boardId
   * @param {Array<string|number>} params.columnIds
   * @param {Array<string|number>} params.swimlaneIds
   * @param {Array<string|number>} [params.quickFilterIds]
   * @returns {Promise<object>} CFD data payload
   */
  async getJiraCFDData({ boardId, columnIds, swimlaneIds, quickFilterIds = [] }) {
    const searchParams = new URLSearchParams();

    swimlaneIds.forEach((sid) => {
      searchParams.append('swimlane_id', String(sid));
    });

    columnIds.forEach((cid) => {
      searchParams.append('column_id', String(cid));
    });

    quickFilterIds.forEach((fid) => {
      searchParams.append('quick_filter_id', String(fid));
    });

    const query = searchParams.toString();
    const url = `${this.baseURL}/api/jira/boards/${encodeURIComponent(
      boardId
    )}/cfd${query ? `?${query}` : ''}`;

    const response = await this.makeRequest(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
    });

    return response;
  }

  /**
   * Test Jira connection using form data without persisting it.
   *
   * @param {object} formData - Raw Jira connection form data
   * @param {string} formData.baseUrl
   * @param {string} formData.username
   * @param {string} formData.apiToken
   * @param {string} formData.password
   * @param {('cloud'|'server')} formData.serverType
   * @returns {Promise<object>} Jira boards payload (same as /rest/agile/1.0/board)
   */
  async testJiraConnection(formData) {
    const isCloud = formData.serverType === 'cloud';

    const payload = {
      jira_type: formData.serverType,
      jira_url: formData.baseUrl,
      // Cloud-specific
      email: isCloud ? formData.username : null,
      token: isCloud ? formData.apiToken : null,
      // Server-specific
      username: !isCloud ? formData.username : null,
      password: !isCloud ? formData.password : null,
    };

    const url = `${this.baseURL}/api/jira/test-connection`;

    const response = await this.makeRequest(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...this.getAuthHeaders(),
      },
      body: JSON.stringify(payload),
    });

    return response;
  }
}

// Export singleton instance
const apiClient = new APIClient();
export default apiClient;
