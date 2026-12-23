import { Link as RouterLink } from 'react-router-dom';
import { Box, Heading, Skeleton, Text } from '@chakra-ui/react';
import useChainSummary from '../hooks/useChainSummary';
import { GENESIS_HEIGHT, isHeightInSummary } from '../utils/historyFloor';
import { normalizeAccountAddress } from '../utils/accountAddress';

const HASH_FIELDS = [
  ['last_results_hash', 'Last results hash'],
  ['app_hash', 'App hash'],
  ['body_hash', 'Body hash'],
  ['validators_hash', 'Validators hash'],
  ['next_validators_hash', 'Next validators hash'],
  ['consensus_hash', 'Consensus hash'],
];

function heightPath(height, summary) {
  if (typeof height !== 'string' || !/^\d+$/.test(height)) return null;
  if (isHeightInSummary(height, summary)) return '/summary';
  return `/block/${height}`;
}

function summaryRangeLabel(endHeight) {
  if (endHeight == null || endHeight === '') return 'N/A';
  return `#${GENESIS_HEIGHT} – #${endHeight}`;
}

function sameAddress(left, right) {
  return (
    typeof left === 'string' &&
    typeof right === 'string' &&
    left.toLowerCase() === right.toLowerCase()
  );
}

function validatorSet(value) {
  if (Array.isArray(value)) return { validators: value, proposer: null };
  if (value && typeof value === 'object' && Array.isArray(value.validators)) {
    const proposer = value.proposer?.address;
    return {
      validators: value.validators,
      proposer: typeof proposer === 'string' ? proposer : null,
    };
  }
  return { validators: [], proposer: null };
}

function HeightLink({ height, summary }) {
  const path = heightPath(height, summary);
  if (!path) {
    return <span className="explorer-home__summary-height-value">{height ?? 'N/A'}</span>;
  }
  return (
    <RouterLink className="explorer-home__summary-height-value" to={path}>
      {height}
    </RouterLink>
  );
}

function HashValue({ value }) {
  if (typeof value !== 'string' || value === '') return 'N/A';
  return <span className="explorer-home__summary-mono">{value}</span>;
}

function BlockIdValue({ blockId }) {
  if (!blockId || typeof blockId !== 'object') return 'N/A';
  const hash = typeof blockId.hash === 'string' && blockId.hash ? blockId.hash : 'N/A';
  return <span className="explorer-home__summary-mono">{hash}</span>;
}

function SummaryLead({ summary }) {
  return (
    <div className="explorer-home__summary-lead">
      <div className="explorer-home__summary-lead-range">
        <span className="explorer-home__stat-label">Height</span>
        <strong>{summaryRangeLabel(summary.end_height)}</strong>
      </div>
      <div className="explorer-home__summary-lead-hash">
        <span className="explorer-home__stat-label">Summary hash</span>
        <HashValue value={summary.summary_hash} />
      </div>
    </div>
  );
}

function ValidatorTable({ title, set }) {
  const { validators, proposer } = validatorSet(set);
  return (
    <table className="explorer-home__summary-table">
      <caption>
        {title}
        <span>{validators.length}</span>
      </caption>
      <thead>
        <tr>
          <th scope="col">Address</th>
          <th scope="col">Power</th>
        </tr>
      </thead>
      <tbody>
        {validators.length === 0 ? (
          <tr>
            <td colSpan={2}>None</td>
          </tr>
        ) : (
          validators.map((validator, index) => {
            const address = typeof validator?.address === 'string' ? validator.address : '';
            const account = normalizeAccountAddress(address);
            const power = validator?.voting_power;
            return (
              <tr key={`${address || 'validator'}-${index}`}>
                <td>
                  {account ? (
                    <RouterLink to={`/validator/${encodeURIComponent(account)}`}>
                      {address}
                    </RouterLink>
                  ) : (
                    <span className="explorer-home__summary-mono">{address || 'N/A'}</span>
                  )}
                  {sameAddress(address, proposer) ? (
                    <span className="explorer-home__summary-proposer">proposer</span>
                  ) : null}
                </td>
                <td>{power == null || power === '' ? 'N/A' : String(power)}</td>
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
}

function SummaryBody({ summary }) {
  return (
    <div className="explorer-home__summary-body">
      <SummaryLead summary={summary} />
      <div className="explorer-home__summary-heights">
        <div className="explorer-home__summary-height">
          <span className="explorer-home__stat-label">Validators selected at height</span>
          <HeightLink height={summary.last_height_validators_changed} summary={summary} />
        </div>
        <div className="explorer-home__summary-height">
          <span className="explorer-home__stat-label">Consensus param set at height:</span>
          <HeightLink height={summary.last_height_consensus_params_changed} summary={summary} />
        </div>
      </div>

      <div className="explorer-home__summary-row">
        <span className="explorer-home__summary-label">Last block id</span>
        <div className="explorer-home__summary-value">
          <BlockIdValue blockId={summary.last_block_id} />
        </div>
      </div>
      {HASH_FIELDS.map(([key, label]) => (
        <div className="explorer-home__summary-row" key={key}>
          <span className="explorer-home__summary-label">{label}</span>
          <div className="explorer-home__summary-value">
            <HashValue value={summary[key]} />
          </div>
        </div>
      ))}

      <div className="explorer-home__summary-sets">
        <ValidatorTable title="Validators" set={summary.validators} />
        <ValidatorTable title="Next validators" set={summary.next_validators} />
      </div>
    </div>
  );
}

function SummaryStatus({ error, isInitialLoad, compact }) {
  if (isInitialLoad) {
    return (
      <div
        className="explorer-home__summary-body explorer-home__summary-body--padded"
        aria-busy="true"
      >
        <Skeleton height={compact ? '48px' : '72px'} />
        {compact ? null : (
          <>
            <Skeleton height="18px" mt={4} />
            <Skeleton height="18px" mt={3} />
            <Skeleton height="18px" mt={3} />
          </>
        )}
      </div>
    );
  }
  if (error) {
    return (
      <div className="explorer-home__summary-body explorer-home__summary-body--padded">
        <Text className="explorer-home__summary-error">Error: {error}</Text>
      </div>
    );
  }
  return (
    <div className="explorer-home__summary-body explorer-home__summary-body--padded">
      <Text className="explorer-home__summary-empty">No summary header is stored yet.</Text>
    </div>
  );
}

/**
 * @param {{ compact?: boolean }} [props]
 */
function SummaryWidget({ compact = false }) {
  const { summary, error, isInitialLoad } = useChainSummary();
  const showStatus = isInitialLoad || (error && !summary) || !summary;

  let body;
  if (showStatus) {
    body = <SummaryStatus error={error} isInitialLoad={isInitialLoad} compact={compact} />;
  } else if (compact) {
    body = (
      <RouterLink className="explorer-home__summary-compact" to="/summary">
        <div className="explorer-home__summary-body">
          <SummaryLead summary={summary} />
        </div>
      </RouterLink>
    );
  } else {
    body = <SummaryBody summary={summary} />;
  }

  return (
    <Box as="section" className="explorer-home__summary" aria-label="Summary">
      <Heading
        className="explorer-home__list-title"
        as="h2"
        size="lg"
        lineHeight="1.2"
        mt={0}
        mb={4}
      >
        Summary
      </Heading>
      {body}
    </Box>
  );
}

export default SummaryWidget;
