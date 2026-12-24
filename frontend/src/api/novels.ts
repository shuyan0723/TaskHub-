import { del, get, post, put } from './http';
import type {
  ChapterDetail,
  ChapterInput,
  ChapterSummary,
  NovelDetail,
  NovelInput,
  NovelSummary,
} from '@/types/novel';

export const novelsApi = {
  mine: () => get<NovelSummary[]>('/api/novels/mine'),
  square: () => get<NovelSummary[]>('/api/novels/square'),
  create: (input: NovelInput) => post<NovelSummary>('/api/novels', input),
  detail: (novelId: number) => get<NovelDetail>(`/api/novels/${novelId}`),
  update: (novelId: number, input: NovelInput) =>
    put<NovelSummary>(`/api/novels/${novelId}`, input),
  remove: (novelId: number) => del<void>(`/api/novels/${novelId}`),
  toggleLike: (novelId: number) => post<NovelSummary>(`/api/novels/${novelId}/like`),
  createChapter: (novelId: number, input: ChapterInput) =>
    post<ChapterSummary>(`/api/novels/${novelId}/chapters`, input),
  updateChapter: (novelId: number, chapterId: number, input: ChapterInput) =>
    put<ChapterSummary>(`/api/novels/${novelId}/chapters/${chapterId}`, input),
  removeChapter: (novelId: number, chapterId: number) =>
    del<void>(`/api/novels/${novelId}/chapters/${chapterId}`),
  chapter: (novelId: number, chapterId: number) =>
    get<ChapterDetail>(`/api/novels/${novelId}/chapters/${chapterId}`),
};
