export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface User {
  _id?: string;
  id?: string;
  name: string;
  email: string;
  age?: number;
  role?: 'user' | 'admin' | 'moderator';
  isActive?: boolean;
  lastLogin?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Product {
  _id?: string;
  id?: string;
  name: string;
  price: number;
  description?: string;
  category?: string;
  stock?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export interface ApiStatus {
  status: 'connecting' | 'online' | 'offline';
  message?: string;
}
