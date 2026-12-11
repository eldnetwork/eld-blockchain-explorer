import { Navigate, useSearchParams, Link as RouterLink } from 'react-router-dom';
import { Box, Heading, Text, Link } from '@chakra-ui/react';
import { resolveSearchQuery } from '../utils/resolveSearch';
import { isHeightInSummary } from '../utils/historyFloor';
import useAsyncResource from '../hooks/useAsyncResource';
import useHistoryFloor from '../hooks/useHistoryFloor';
import SummaryWidget from '../components/SummaryWidget';
import NotFoundPage from './NotFoundPage';
import './ExplorerDataPages.css';

/**
 * Human label for a search hit that was folded into the chain summary.
 * @param {{ kind: string, path: string, height?: number | null }} hit
 * @param {string} query
 */
function summarizedObjectLabel(hit, query) {
  if (hit.kind === 'block') {
    const height = hit.height ?? query;
    return `Block #${height}`;
  }
  if (hit.kind === 'tx') {
    const id = query.startsWith('0x') || query.startsWith('0X') ? query : `0x${query}`;
    const short =
      id.length > 18 ? `${id.slice(0, 10)}…${id.slice(-6)}` : id;
    return `Transaction ${short}`;
  }
  return 'This object';
}

/**
 * Resolves `?q=` to a resource route, or shows no-results.
 * Heights inside the Tendermint summary window stay on this page with the summary.
 */
function SearchPage() {
  const [params] = useSearchParams();
  const q = params.get('q') || '';
  const trimmed = q.trim();
  const { summary, ready: summaryReady, isInitialLoad: summaryLoading } = useHistoryFloor();
  const { data: hit, loading: searchLoading } = useAsyncResource({
    fetcher: (signal) => resolveSearchQuery(q, { signal }),
    deps: [q],
    enabled: Boolean(trimmed),
  });

  if (!trimmed || (!searchLoading && !hit?.path)) {
    return <NotFoundPage title="No results" />;
  }

  if (searchLoading || !hit?.path || summaryLoading || !summaryReady) {
    return (
      <Box className="explorer-page" p={8} textAlign="center">
        <Text className="explorer-page__muted">Searching…</Text>
      </Box>
    );
  }

  const inSummary =
    (hit.kind === 'block' || hit.kind === 'tx') && isHeightInSummary(hit.height, summary);

  if (inSummary) {
    const label = summarizedObjectLabel(hit, trimmed);
    return (
      <Box className="explorer-page" p={8} maxW="960px" mx="auto">
        <Box mb={6}>
          <Link as={RouterLink} to="/" className="explorer-page__crumb-link">
            ← Back
          </Link>
        </Box>
        <Heading as="h1" className="explorer-page__title" mb={4}>
          Search result
        </Heading>
        <Text className="explorer-page__muted" mb={8}>
          {label} is included in the summary.
        </Text>
        <SummaryWidget />
      </Box>
    );
  }

  return <Navigate to={hit.path} replace />;
}

export default SearchPage;
