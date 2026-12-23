import { get, post } from './http';
import type { CreatePostInput, Post } from '@/types/post';

export const postsApi = {
  create: (input: CreatePostInput) => post<Post>('/api/posts', input),
  myPosts: () => get<Post[]>('/api/posts/my'),
};
