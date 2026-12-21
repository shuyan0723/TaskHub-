import { get, post } from './http';
import type { AuthResponse, LoginInput, RegisterInput, User } from '@/types/user';

export const authApi = {
  register: (input: RegisterInput) => post<User>('/api/auth/register', input),
  login: (input: LoginInput) => post<AuthResponse>('/api/auth/login', input),
  me: () => get<User>('/api/users/me'),
};
