import { useCallback, useEffect, useRef, useState } from 'react';

import { adminApi } from '@/api/admin';
import type { User } from '@/types/user';
import { getErrorMessage } from '@/utils/error';

const PAGE_SIZE = 10;

export function useAdminUsers() {
  const [items, setItems] = useState<User[]>([]);
  const [page, setPage] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [keywordInput, setKeywordInput] = useState('');
  const [keyword, setKeyword] = useState('');

  const requestId = useRef(0);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setKeyword(keywordInput.trim()), 400);
    return () => clearTimeout(timer);
  }, [keywordInput]);

  const loadFirstPage = useCallback(
    async (mode: 'initial' | 'refresh') => {
      const currentRequest = ++requestId.current;
      loadingMoreRef.current = false;
      setError(null);
      if (mode === 'refresh') {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const result = await adminApi.listUsers({
          page: 0,
          size: PAGE_SIZE,
          keyword: keyword || undefined,
        });
        if (currentRequest !== requestId.current) {
          return;
        }
        setItems(result.content);
        setPage(result.page);
        setTotalElements(result.totalElements);
        setTotalPages(result.totalPages);
        setHasMore(result.page + 1 < result.totalPages);
      } catch (err) {
        if (currentRequest === requestId.current) {
          setError(getErrorMessage(err, '加载用户失败，请重试'));
        }
      } finally {
        if (currentRequest === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [keyword],
  );

  useEffect(() => {
    setItems([]);
    setPage(0);
    setTotalElements(0);
    setTotalPages(0);
    setHasMore(false);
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
      const result = await adminApi.listUsers({
        page: nextPage,
        size: PAGE_SIZE,
        keyword: keyword || undefined,
      });
      if (currentRequest !== requestId.current) {
        return;
      }
      setItems((previous) => [...previous, ...result.content]);
      setPage(result.page);
      setTotalElements(result.totalElements);
      setTotalPages(result.totalPages);
      setHasMore(result.page + 1 < result.totalPages);
    } catch (err) {
      if (currentRequest === requestId.current) {
        setError(getErrorMessage(err, '加载更多失败'));
      }
    } finally {
      loadingMoreRef.current = false;
      setLoadingMore(false);
    }
  }, [loading, refreshing, hasMore, page, keyword]);

  const refresh = useCallback(async () => {
    await loadFirstPage('refresh');
  }, [loadFirstPage]);

  return {
    items,
    page,
    totalElements,
    totalPages,
    hasMore,
    loading,
    refreshing,
    loadingMore,
    error,
    keywordInput,
    setKeywordInput,
    loadMore,
    refresh,
  };
}
