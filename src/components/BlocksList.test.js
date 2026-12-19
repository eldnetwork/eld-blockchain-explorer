import { ChakraProvider } from '@chakra-ui/react';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import BlocksList from './BlocksList';
import useBlocks from '../hooks/useBlocks';
import useHistoryFloor from '../hooks/useHistoryFloor';
import { formatLocalDateTime } from '../utils/formatDateTime';

const navigate = vi.fn();

vi.mock('../hooks/useBlocks', () => ({
  default: vi.fn(),
  BLOCKS_PER_PAGE: 20,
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
        <BlocksList />
      </MemoryRouter>
    </ChakraProvider>,
  );
}

describe('BlocksList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  test('appends a summary row on the oldest page and opens /summary', () => {
    useBlocks.mockReturnValue({
      blocks: [
        {
          header: { height: '1242', time: '2026-04-01T12:00:00.000Z' },
          num_txs: '1',
        },
      ],
      totalPages: 1,
      effectivePage: 1,
      loading: false,
      error: null,
      isInitialLoad: false,
    });
    useHistoryFloor.mockReturnValue({
      summary: {
        end_height: '1240',
        summary_hash: '454D38CAD8FAB0D9664F5422AD189AB41BF1F12FBBF018808EF019D9E5420285',
      },
      summaryEndHeight: 1240,
    });

    renderList();

    expect(screen.getByTestId('summary-list-item')).toHaveTextContent('Summary #1240');
    expect(
      screen.getAllByText(formatLocalDateTime('2026-04-01T12:00:00.000Z', '')).length,
    ).toBeGreaterThan(0);
    fireEvent.click(screen.getByTestId('summary-list-item'));
    expect(navigate).toHaveBeenCalledWith('/summary');
  });

  test('hides the summary row on newer pages', () => {
    useBlocks.mockReturnValue({
      blocks: [
        {
          header: { height: '2000', time: '2026-04-01T12:00:00.000Z' },
          num_txs: '0',
        },
      ],
      totalPages: 2,
      effectivePage: 1,
      loading: false,
      error: null,
      isInitialLoad: false,
    });
    useHistoryFloor.mockReturnValue({
      summary: { end_height: '1240', summary_hash: 'AA' },
      summaryEndHeight: 1240,
    });

    renderList();

    expect(screen.queryByTestId('summary-list-item')).not.toBeInTheDocument();
  });
});
