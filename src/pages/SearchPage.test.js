import { ChakraProvider } from '@chakra-ui/react';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import SearchPage from './SearchPage';
import { resolveSearchQuery } from '../utils/resolveSearch';
import useHistoryFloor from '../hooks/useHistoryFloor';

vi.mock('../utils/resolveSearch', () => ({
  resolveSearchQuery: vi.fn(),
}));

vi.mock('../hooks/useHistoryFloor', () => ({
  default: vi.fn(),
}));

vi.mock('../components/SummaryWidget', () => ({
  default: function MockSummaryWidget() {
    return <div>Summary widget</div>;
  },
}));

function renderSearch(q) {
  return render(
    <ChakraProvider>
      <MemoryRouter initialEntries={[`/search?q=${encodeURIComponent(q)}`]}>
        <Routes>
          <Route path="/search" element={<SearchPage />} />
          <Route path="/block/:height" element={<div>Block page</div>} />
          <Route path="/tx/:hash" element={<div>Tx page</div>} />
        </Routes>
      </MemoryRouter>
    </ChakraProvider>,
  );
}

describe('SearchPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('shows the summary when a block height is inside the summary window', async () => {
    resolveSearchQuery.mockResolvedValue({ kind: 'block', path: '/block/42', height: 42 });
    useHistoryFloor.mockReturnValue({
      summary: { end_height: '100' },
      ready: true,
      isInitialLoad: false,
    });

    renderSearch('42');

    expect(await screen.findByText('Block #42 is included in the summary.')).toBeInTheDocument();
    expect(screen.getByText('Summary widget')).toBeInTheDocument();
    expect(screen.queryByText('Block page')).not.toBeInTheDocument();
  });

  test('navigates to the block page when the height is still retained', async () => {
    resolveSearchQuery.mockResolvedValue({ kind: 'block', path: '/block/150', height: 150 });
    useHistoryFloor.mockReturnValue({
      summary: { end_height: '100' },
      ready: true,
      isInitialLoad: false,
    });

    renderSearch('150');

    await waitFor(() => {
      expect(screen.getByText('Block page')).toBeInTheDocument();
    });
  });

  test('shows the summary for a tx whose block height was summarized', async () => {
    const hash = `0x${'ab'.repeat(32)}`;
    resolveSearchQuery.mockResolvedValue({ kind: 'tx', path: `/tx/${hash}`, height: 40 });
    useHistoryFloor.mockReturnValue({
      summary: { end_height: '100' },
      ready: true,
      isInitialLoad: false,
    });

    renderSearch(hash);

    expect(
      await screen.findByText(/Transaction .* is included in the summary\./),
    ).toBeInTheDocument();
    expect(screen.getByText('Summary widget')).toBeInTheDocument();
  });
});
