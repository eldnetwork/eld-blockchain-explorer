import { ChakraProvider } from '@chakra-ui/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import TransactionsList from './TransactionsList';
import useTransactions from '../hooks/useTransactions';
import useHistoryFloor from '../hooks/useHistoryFloor';
import { formatLocalDateTime } from '../utils/formatDateTime';

const navigate = vi.fn();

vi.mock('../hooks/useTransactions', () => ({
  default: vi.fn(),
}));

vi.mock('../hooks/useHistoryFloor', () => ({
  default: vi.fn(),
}));

vi.mock('./SummaryListItem', () => ({
  default: function MockSummaryListItem({ summaryEndHeight }) {
    return (
      <li data-testid="summary-list-item" onClick={() => navigate('/summary')}>
        Summary #{summaryEndHeight}
      </li>
    );
  },
}));

vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual('react-router-dom');
  return {
    ...actual,
    useNavigate: () => navigate,
  };
});

function renderList() {
  return render(
    <ChakraProvider>
      <MemoryRouter>
        <TransactionsList />
      </MemoryRouter>
    </ChakraProvider>,
  );
}

describe('TransactionsList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('appends a summary row when there are no older txs', () => {
    useTransactions.mockReturnValue({
      transactions: [
        {
          id: '0xabc',
          timestamp: 1710000000,
          tx: { payload: { type: 'Transfer' } },
          block_height: 1250,
        },
      ],
      loading: false,
      error: null,
      isInitialLoad: false,
      activePage: 0,
      canGoOlder: false,
      canGoNewer: false,
      canGoFirst: false,
      goOlder: vi.fn(),
      goNewer: vi.fn(),
      goToFirst: vi.fn(),
    });
    useHistoryFloor.mockReturnValue({
      summary: { end_height: '1240', summary_hash: 'AA' },
      summaryEndHeight: 1240,
    });

    renderList();

    expect(screen.getByTestId('summary-list-item')).toHaveTextContent('Summary #1240');
    expect(screen.getAllByText(formatLocalDateTime(1710000000)).length).toBeGreaterThan(0);
    fireEvent.click(screen.getByTestId('summary-list-item'));
    expect(navigate).toHaveBeenCalledWith('/summary');
  });

  test('hides the summary row while older pages remain', () => {
    useTransactions.mockReturnValue({
      transactions: [
        {
          id: '0xabc',
          timestamp: 1710000000,
          tx: { payload: { type: 'Transfer' } },
          block_height: 2000,
        },
      ],
      loading: false,
      error: null,
      isInitialLoad: false,
      activePage: 0,
      canGoOlder: true,
      canGoNewer: false,
      canGoFirst: false,
      goOlder: vi.fn(),
      goNewer: vi.fn(),
      goToFirst: vi.fn(),
    });
    useHistoryFloor.mockReturnValue({
      summary: { end_height: '1240', summary_hash: 'AA' },
      summaryEndHeight: 1240,
    });

    renderList();

    expect(screen.queryByTestId('summary-list-item')).not.toBeInTheDocument();
  });
});
