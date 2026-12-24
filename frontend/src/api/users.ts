import { post, put, request } from './http';
import type { ChangePasswordInput, UpdateProfileInput, User } from '@/types/user';

export interface AvatarPreview {
  previewId: string;
  previewUrl: string;
}

export const usersApi = {
  updateProfile: (input: UpdateProfileInput) => put<User>('/api/users/me', input),
  changePassword: (input: ChangePasswordInput) =>
    put<void>('/api/users/me/password', input),
  uploadAvatar: (formData: FormData) => post<User>('/api/users/me/avatar', formData),
  generateAvatar: (prompt?: string) =>
    request<AvatarPreview>({
      method: 'POST',
      url: '/api/users/me/avatar/ai',
      data: prompt?.trim() ? { prompt: prompt.trim() } : {},
      timeout: 120000,
    }),
  confirmAvatar: (previewId: string) =>
    request<User>({
      method: 'POST',
      url: '/api/users/me/avatar/ai/confirm',
      data: { previewId },
      timeout: 30000,
    }),
};
