export interface CirclePost {
  id: number;
  title: string;
  content: string;
  authorId: number;
  authorName: string;
  authorAvatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
  commentCount: number;
}

export interface CircleComment {
  id: number;
  postId: number;
  content: string;
  authorId: number;
  authorName: string;
  authorAvatarUrl: string | null;
  createdAt: string;
}

export interface CirclePostPageQuery {
  page?: number;
  size?: number;
}
