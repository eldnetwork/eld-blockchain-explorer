import { indexerGet, isAbortError } from '../api';
import useAsyncResource from './useAsyncResource';
import useLatestHeight from './useLatestHeight';

const DEFAULT_PAGE_SIZE = 20;

function usePinboardPosts(page = 0, pageSize = DEFAULT_PAGE_SIZE, order = 'desc') {
  const latestHeight = useLatestHeight();
  const { data, loading, error } = useAsyncResource({
    fetcher: async (signal) => {
      try {
        const params = new URLSearchParams({
          order,
          page: String(page),
          page_size: String(pageSize),
        });
        const result = await indexerGet(`/v1/pinboard/posts?${params.toString()}`, { signal });
        const nextItems = Array.isArray(result?.items) ? result.items : [];
        const nextPagination = result?.pagination || {};
        return {
          items: nextItems,
          hasMore: Boolean(nextPagination.has_more),
          page: typeof nextPagination.page === 'number' ? nextPagination.page : page,
          pageSize:
            typeof nextPagination.page_size === 'number' ? nextPagination.page_size : pageSize,
          nextCursor: nextPagination.next_cursor ?? null,
        };
      } catch (err) {
        if (isAbortError(err)) throw err;
        throw new Error(`Failed to fetch pinboard posts: ${err.message}`);
      }
    },
    deps: [order, page, pageSize],
    refreshKey: page === 0 ? latestHeight : undefined,
    initialData: {
      items: [],
      hasMore: false,
      page,
      pageSize,
      nextCursor: null,
    },
    resetDataOnError: true,
  });

  return {
    items: data?.items ?? [],
    hasMore: data?.hasMore ?? false,
    loading,
    error,
    page: data?.page ?? page,
    pageSize: data?.pageSize ?? pageSize,
    nextCursor: data?.nextCursor ?? null,
  };
}

export default usePinboardPosts;
