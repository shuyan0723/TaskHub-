import { get, post } from './http';
import type { PageResponse } from '@/types/api';
import type { CircleComment, CirclePost, CirclePostPageQuery } from '@/types/circle';

export const circleApi = {
  listPosts: (query: CirclePostPageQuery = {}) =>
    get<PageResponse<CirclePost>>('/api/circle/posts', query),
  getPost: (postId: number) => get<CirclePost>(`/api/circle/posts/${postId}`),
  listComments: (postId: number) =>
    get<CircleComment[]>(`/api/circle/posts/${postId}/comments`),
  addComment: (postId: number, content: string) =>
    post<CircleComment>(`/api/circle/posts/${postId}/comments`, { content }),
};
