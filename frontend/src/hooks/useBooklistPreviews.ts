import { useCallback, useEffect, useState } from 'react';

import { homeApi } from '@/api/home';
import { BOOK_COLLECTIONS, type BookCategory } from '@/constants/bookCategories';
import type { Book } from '@/types/book';
import { getErrorMessage } from '@/utils/error';

export interface BooklistPreview {
  category: BookCategory;
  books: Book[];
  total: number;
}

export function useBooklistPreviews() {
  const [previews, setPreviews] = useState<BooklistPreview[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (mode: 'initial' | 'refresh') => {
    setError(null);
    if (mode === 'refresh') {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const results = await Promise.all(
        BOOK_COLLECTIONS.map(async (category) => {
          const response = await homeApi.get(0, 3, {
            tag: category.tag,
            language: category.language,
          });
          return {
            category,
            books: response.recommendations.content,
            total: response.recommendations.totalElements,
          };
        }),
      );
      setPreviews(results);
    } catch (err) {
      setError(getErrorMessage(err, '加载书单失败，请重试'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load('initial');
  }, [load]);

  const refresh = useCallback(async () => {
    await load('refresh');
  }, [load]);

  return { previews, loading, refreshing, error, refresh };
}
