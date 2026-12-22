import { useCallback, useEffect, useRef, useState } from 'react';

import { recommendationsApi } from '@/api/recommendations';
import type { RecommendationItem } from '@/types/recommendation';
import { getErrorMessage } from '@/utils/error';

const PAGE_SIZE = 6;

export function useRecommendations() {
  const [items, setItems] = useState<RecommendationItem[]>([]);
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async (targetPage: number) => {
    const currentRequest = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await recommendationsApi.books(targetPage, PAGE_SIZE);
      if (currentRequest !== requestId.current) {
        return;
      }
      setItems(result.items);
      setPage(result.page);
      setTotal(result.total);
      setHasMore(result.hasMore);
    } catch (err) {
      if (currentRequest === requestId.current) {
        setError(getErrorMessage(err, '加载推荐失败'));
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    void load(0);
  }, [load]);

  const refresh = useCallback(async () => {
    await load(0);
  }, [load]);

  const nextBatch = useCallback(async () => {
    if (loading) {
      return;
    }
    await load(hasMore ? page + 1 : 0);
  }, [hasMore, load, loading, page]);

  return { items, page, total, hasMore, loading, error, refresh, nextBatch };
}
