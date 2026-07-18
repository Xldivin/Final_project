import { apiClient } from './api';

export interface LoginResponse {
  message: string;
  user: {
    id: number;
    name: string;
    email: string;
    role_id: number;
    supplier_id?: number | null;
    department: string;
    is_active: boolean;
    phone: string | null;
  };
  token: string;
}

export interface SignupResponse {
  message: string;
  user: {
    id: number;
    name: string;
    email: string;
    created_at: string;
  };
}

export interface User {
  id: number;
  name: string;
  email: string;
  role_id: number;
  supplier_id?: number | null;
  department: string;
  is_active: boolean;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface AuthResponse {
  message: string;
  user: User;
}

export const authService = {
  async login(email: string, password: string): Promise<LoginResponse> {
    return apiClient.post('/auth/login', { email, password });
  },

  async signup(
    name: string,
    email: string,
    password: string,
    passwordConfirmation: string,
    roleId: number = 3
  ): Promise<SignupResponse> {
    return apiClient.post('/auth/signup', {
      name,
      email,
      password,
      password_confirmation: passwordConfirmation,
      role_id: roleId,
    });
  },

  async logout(): Promise<{ message: string }> {
    return apiClient.post('/auth/logout', {});
  },

  async getCurrentUser(): Promise<AuthResponse> {
    return apiClient.get('/auth/me');
  },

  async refreshToken(): Promise<{ message: string; token: string }> {
    return apiClient.post('/auth/refresh', {});
  },

  async forgotPassword(email: string): Promise<{ message: string; reset_token?: string | null }> {
    return apiClient.post('/auth/forgot-password', { email });
  },

  async resetPassword(
    email: string,
    token: string,
    password: string,
    passwordConfirmation: string
  ): Promise<{ message: string }> {
    return apiClient.post('/auth/reset-password', {
      email,
      token,
      password,
      password_confirmation: passwordConfirmation,
    });
  },

  saveToken(token: string): void {
    localStorage.setItem('auth_token', token);
  },

  removeToken(): void {
    localStorage.removeItem('auth_token');
  },

  // Local storage helpers for user data only
  saveUser(user: User): void {
    localStorage.setItem('user', JSON.stringify(user));
  },

  getUser(): User | null {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  },

  removeUser(): void {
    localStorage.removeItem('user');
  },

  clearAuth(): void {
    this.removeUser();
    this.removeToken();
  },
};
