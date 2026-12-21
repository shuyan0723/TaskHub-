import { useCallback, useEffect, useRef, useState } from 'react';

import { adminApi, type AdminTaskListParams } from '@/api/admin';
import type { Task, TaskPriority, TaskStatus } from '@/types/task';
import { getErrorMessage } from '@/utils/error';
import type { SortBy, SortDir } from '@/utils/taskMeta';

const PAGE_SIZE = 10;

export function useAdminTasks() {
  const [items, setItems] = useState<Task[]>([]);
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
  const [userIdInput, setUserIdInput] = useState('');
  const [userId, setUserId] = useState('');
  const [status, setStatus] = useState<TaskStatus | undefined>(undefined);
  const [priority, setPriority] = useState<TaskPriority | undefined>(undefined);
  const [sortBy, setSortBy] = useState<SortBy>('createdAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');

  const requestId = useRef(0);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setKeyword(keywordInput.trim());
      setUserId(userIdInput.trim());
    }, 400);
    return () => clearTimeout(timer);
  }, [keywordInput, userIdInput]);

  const buildParams = useCallback(
    (pageToLoad: number): AdminTaskListParams => {
      const parsedUserId = userId ? Number(userId) : NaN;
      return {
        page: pageToLoad,
        size: PAGE_SIZE,
        userId:
          Number.isInteger(parsedUserId) && parsedUserId > 0 ? parsedUserId : undefined,
        status,
        priority,
        keyword: keyword || undefined,
        sortBy,
        sortDir,
      };
    },
    [userId, status, priority, keyword, sortBy, sortDir],
  );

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
        const result = await adminApi.listTasks(buildParams(0));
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
          setError(getErrorMessage(err, '加载任务失败，请重试'));
        }
      } finally {
        if (currentRequest === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [buildParams],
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
      const result = await adminApi.listTasks(buildParams(nextPage));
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
  }, [loading, refreshing, hasMore, page, buildParams]);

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
    userIdInput,
    setUserIdInput,
    status,
    setStatus,
    priority,
    setPriority,
    sortBy,
    setSortBy,
    sortDir,
    setSortDir,
    loadMore,
    refresh,
  };
}
