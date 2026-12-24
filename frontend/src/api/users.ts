import { post, put, request } from './http';
import type { ChangePasswordInput, UpdateProfileInput, User } from '@/types/user';

export const usersApi = {
  updateProfile: (input: UpdateProfileInput) => put<User>('/api/users/me', input),
  changePassword: (input: ChangePasswordInput) =>
    put<void>('/api/users/me/password', input),
  uploadAvatar: (formData: FormData) => post<User>('/api/users/me/avatar', formData),
  generateAvatar: (prompt?: string) =>
    request<User>({
      method: 'POST',
      url: '/api/users/me/avatar/ai',
      data: prompt?.trim() ? { prompt: prompt.trim() } : {},
      timeout: 120000,
    }),
};
