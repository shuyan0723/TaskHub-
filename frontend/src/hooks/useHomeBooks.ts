import { useCallback, useEffect, useRef, useState } from 'react';

import { homeApi, type HomeFilters } from '@/api/home';
import type { Book } from '@/types/book';
import { getErrorMessage } from '@/utils/error';

const PAGE_SIZE = 20;

export function useHomeBooks(filters: HomeFilters = {}) {
  const tag = filters.tag;
  const language = filters.language;
  const keyword = filters.keyword;
  const [items, setItems] = useState<Book[]>([]);
  const [continueReading, setContinueReading] = useState<Book[]>([]);
  const [page, setPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requestId = useRef(0);
  const loadingMoreRef = useRef(false);

  const loadFirstPage = useCallback(async (mode: 'initial' | 'refresh') => {
    const currentRequest = ++requestId.current;
    loadingMoreRef.current = false;
    setError(null);
    if (mode === 'refresh') {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    try {
      const result = await homeApi.get(0, PAGE_SIZE, { tag, language, keyword });
      if (currentRequest !== requestId.current) {
        return;
      }
      setContinueReading(result.continueReading ?? []);
      setItems(result.recommendations.content);
      setPage(result.recommendations.page);
      setTotalElements(result.recommendations.totalElements);
      setHasMore(result.recommendations.page + 1 < result.recommendations.totalPages);
    } catch (err) {
      if (currentRequest === requestId.current) {
        setError(getErrorMessage(err, '加载书籍失败，请重试'));
      }
    } finally {
      if (currentRequest === requestId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, [tag, language, keyword]);

  useEffect(() => {
    void loadFirstPage('initial');
  }, [loadFirstPage]);

  const loadMore = useCallback(async () => {
    if (loading || refreshing || loadingMoreRef.current || !hasMore) {
      return;
    }

    loadingMoreRef.current = true;
    setLoadingMore(true);
    const currentRequest = requestId.current;
    const nextPage = page + 1;

    try {
      const result = await homeApi.get(nextPage, PAGE_SIZE, { tag, language, keyword });
      if (currentRequest !== requestId.current) {
        return;
      }
      setItems((previous) => [...previous, ...result.recommendations.content]);
      setPage(result.recommendations.page);
      setTotalElements(result.recommendations.totalElements);
      setHasMore(result.recommendations.page + 1 < result.recommendations.totalPages);
    } catch (err) {
      if (currentRequest === requestId.current) {
        setError(getErrorMessage(err, '加载更多失败'));
      }
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [loading, refreshing, hasMore, page, tag, language, keyword]);

  const refresh = useCallback(async () => {
    await loadFirstPage('refresh');
  }, [loadFirstPage]);

  return {
    items,
    continueReading,
    totalElements,
    loading,
    refreshing,
    loadingMore,
    hasMore,
    error,
    loadMore,
    refresh,
  };
}
