const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api';

export const apiClient = {
  async request<T>(
    method: string,
    endpoint: string,
    data?: unknown,
    token?: string
  ): Promise<T> {
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    const authToken = token || localStorage.getItem('auth_token');

    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method,
      headers,
      credentials: 'include', // Include cookies automatically
      body: data ? JSON.stringify(data) : undefined,
    });

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}`;
      let errorData = {};

      try {
        errorData = await response.json();
        errorMessage = errorData.message || errorMessage;
      } catch (parseError) {
        // If we can't parse the JSON, use a generic message based on status
        switch (response.status) {
          case 400:
            errorMessage = 'Bad request. Please check your input.';
            break;
          case 401:
            errorMessage = 'Authentication required. Please log in.';
            break;
          case 403:
            errorMessage = 'Access denied. You do not have permission.';
            break;
          case 404:
            errorMessage = 'The requested resource was not found.';
            break;
          case 422:
            errorMessage = 'Validation failed. Please check your input.';
            break;
          case 429:
            errorMessage = 'Too many requests. Please try again later.';
            break;
          case 500:
            errorMessage = 'Server error. Please try again later.';
            break;
          default:
            errorMessage = `Request failed with status ${response.status}`;
        }
      }

      throw {
        status: response.status,
        message: errorMessage,
        errors: errorData.errors || {},
      };
    }

    return response.json();
  },

  get<T>(endpoint: string, token?: string): Promise<T> {
    return this.request<T>('GET', endpoint, undefined, token);
  },

  post<T>(endpoint: string, data?: unknown, token?: string): Promise<T> {
    return this.request<T>('POST', endpoint, data, token);
  },

  put<T>(endpoint: string, data?: unknown, token?: string): Promise<T> {
    return this.request<T>('PUT', endpoint, data, token);
  },

  patch<T>(endpoint: string, data?: unknown, token?: string): Promise<T> {
    return this.request<T>('PATCH', endpoint, data, token);
  },

  delete<T>(endpoint: string, token?: string): Promise<T> {
    return this.request<T>('DELETE', endpoint, undefined, token);
  },

  async download(endpoint: string, token?: string): Promise<Blob> {
    const headers: HeadersInit = {
      'Accept': '*/*',
    };

    const authToken = token || localStorage.getItem('auth_token');

    if (authToken) {
      headers['Authorization'] = `Bearer ${authToken}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      method: 'GET',
      headers,
      credentials: 'include',
    });

    if (!response.ok) {
      throw {
        status: response.status,
        message: `Download failed with status ${response.status}`,
        errors: {},
      };
    }

    return response.blob();
  },
};
