import { post, put } from './http';
import type { UpdateProfileInput, User } from '@/types/user';

export const usersApi = {
  updateProfile: (input: UpdateProfileInput) => put<User>('/api/users/me', input),
  uploadAvatar: (formData: FormData) => post<User>('/api/users/me/avatar', formData),
};
