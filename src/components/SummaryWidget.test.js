import { ChakraProvider } from '@chakra-ui/react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import SummaryWidget from './SummaryWidget';
import useChainSummary from '../hooks/useChainSummary';

vi.mock('../hooks/useChainSummary', () => ({
  default: vi.fn(),
}));

const summary = {
  end_height: '5160',
  summary_hash: '1614418390D4A72622502E1941FB8B896D8F1A14AF50B0F3845053AF72932DC9',
  last_block_id: {
    hash: 'FDF22E158093497B86D5A59314B0117E37BA96318A18B665DF6D0A6041A83448',
    parts: {
      total: 1,
      hash: '49AB1D0ABEC88555BC5F9D03FDEAB8F6450F79B9322BC49EB52FBD368C6C03B4',
    },
  },
  last_results_hash: 'E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855',
  app_hash: 'E416AB84297B29615B0A93C828462CB4F0E8358C897A9B3B8701B720503C5C75',
  body_hash: '9CD7DB342906449EE27C108531657AB58A403806AC84CBF3645AC40489B7E35F',
  validators_hash: '94E8C3C0A6C6708C561289B9A982094C3B0EBC0EAEEBDC1699AD4FBF9D4DF6BA',
  next_validators_hash: '94E8C3C0A6C6708C561289B9A982094C3B0EBC0EAEEBDC1699AD4FBF9D4DF6BA',
  consensus_hash: '048091BC7DDC283F77BFBF91D73C44DA58C3DF8A9CBC867405D8B7F3DAADA22F',
  last_height_validators_changed: '5162',
  last_height_consensus_params_changed: '1',
  validators: {
    validators: [
      {
        address: '00B808B6728B30E5AC2B3A0F3250BD53D0D09354',
        voting_power: 10,
      },
      {
        address: '455F0F6AEE86BCA17A2C6A3E5543C0D836CB303C',
        voting_power: 10,
      },
    ],
    proposer: { address: '00B808B6728B30E5AC2B3A0F3250BD53D0D09354' },
  },
  next_validators: {
    validators: [
      {
        address: '455F0F6AEE86BCA17A2C6A3E5543C0D836CB303C',
        voting_power: 10,
      },
    ],
    proposer: { address: '455F0F6AEE86BCA17A2C6A3E5543C0D836CB303C' },
  },
  consensus_params: {
    block: { max_bytes: '22020096', max_gas: '-1', time_iota_ms: '1000' },
    evidence: {
      max_age_num_blocks: '100000',
      max_age_duration: '172800000000000',
      max_bytes: '1048576',
    },
    validator: { pub_key_types: ['ed25519'] },
    version: { app_version: '0' },
  },
};

function renderWidget(props = {}) {
  return render(
    <ChakraProvider>
      <MemoryRouter>
        <SummaryWidget {...props} />
      </MemoryRouter>
    </ChakraProvider>,
  );
}

describe('SummaryWidget', () => {
  test('shows the summary header', () => {
    useChainSummary.mockReturnValue({ summary, error: null, isInitialLoad: false });
    renderWidget();

    expect(screen.queryByRole('heading', { name: 'Summary' })).not.toBeInTheDocument();
    expect(screen.getByText('Summary height')).toBeInTheDocument();
    expect(screen.getByText('#1 – #5160')).toBeInTheDocument();
    expect(screen.getByText(summary.summary_hash)).toBeInTheDocument();
    expect(screen.getByText('Validators selected at height')).toBeInTheDocument();
    expect(screen.getByText('Consensus param set at height:')).toBeInTheDocument();
    expect(screen.queryByText('Validators changed')).not.toBeInTheDocument();
    expect(screen.queryByText('Consensus params changed')).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: '5162' })).toHaveAttribute('href', '/block/5162');
    expect(screen.getByRole('link', { name: '1' })).toHaveAttribute('href', '/summary');
    expect(screen.getByText(summary.last_block_id.hash)).toBeInTheDocument();
    expect(screen.queryByText(summary.last_block_id.parts.hash)).not.toBeInTheDocument();
    expect(screen.queryByText(/1 part/)).not.toBeInTheDocument();
    expect(screen.queryByText('Max bytes')).not.toBeInTheDocument();
    expect(screen.queryByText('Max gas')).not.toBeInTheDocument();
    expect(screen.queryByText('Time iota')).not.toBeInTheDocument();
    expect(screen.queryByText('Evidence max blocks')).not.toBeInTheDocument();
    expect(screen.queryByText('Evidence max age')).not.toBeInTheDocument();
    expect(screen.queryByText('Evidence max bytes')).not.toBeInTheDocument();
    expect(screen.queryByText('Pub key types')).not.toBeInTheDocument();
    expect(screen.queryByText('Protocol Version')).not.toBeInTheDocument();

    const proposer = screen.getByRole('link', {
      name: /00B808B6728B30E5AC2B3A0F3250BD53D0D09354/,
    });
    expect(proposer).toHaveAttribute(
      'href',
      '/validator/0x00b808b6728b30e5ac2b3a0f3250bd53d0d09354',
    );
    expect(proposer.parentElement).toHaveTextContent('proposer');
  });

  test('shows only the height range and hash on the home widget', () => {
    useChainSummary.mockReturnValue({ summary, error: null, isInitialLoad: false });
    renderWidget({ compact: true });

    expect(screen.queryByRole('heading', { name: 'Summary' })).not.toBeInTheDocument();
    expect(screen.getByText('Summary height')).toBeInTheDocument();
    expect(screen.getByText('#1 – #5160')).toBeInTheDocument();
    expect(screen.getByText(summary.summary_hash)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /#1 – #5160/ })).toHaveAttribute('href', '/summary');
    expect(screen.queryByText('Validators selected at height')).not.toBeInTheDocument();
    expect(screen.queryByText(summary.last_block_id.hash)).not.toBeInTheDocument();
    expect(screen.queryByText('Validators')).not.toBeInTheDocument();
  });

  test('says when no summary header is stored', () => {
    useChainSummary.mockReturnValue({ summary: null, error: null, isInitialLoad: false });
    renderWidget();
    expect(screen.getByText('No summary header is stored yet.')).toBeInTheDocument();
  });

  test('shows a load error', () => {
    useChainSummary.mockReturnValue({
      summary: null,
      error: 'Internal error',
      isInitialLoad: false,
    });
    renderWidget();
    expect(screen.getByText('Error: Internal error')).toBeInTheDocument();
  });
});
