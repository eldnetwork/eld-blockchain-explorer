import { ListItem, HStack, VStack, Text } from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faLayerGroup } from '@fortawesome/free-solid-svg-icons';
import AsciiBox from './AsciiBox';
import { GENESIS_HEIGHT } from '../utils/historyFloor';
import { BORDER_RADIUS } from '../utils/constants';

function formatSummaryHash(hash) {
  if (typeof hash !== 'string' || hash === '') return null;
  if (hash.length <= 16) return hash;
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`;
}

/**
 * Oldest-page footer row for block/tx lists: height range covered by the summary.
 *
 * @param {{
 *   summaryEndHeight: number,
 *   summaryHash?: string | null,
 * }} props
 */
function SummaryListItem({ summaryEndHeight, summaryHash = null }) {
  const navigate = useNavigate();
  const summaryHashLabel = formatSummaryHash(summaryHash);

  return (
    <ListItem
      onClick={() => navigate('/summary')}
      cursor="pointer"
      _hover={{ opacity: 0.8 }}
      transition="all 0.2s"
    >
      <AsciiBox
        className="explorer-home__list-item explorer-home__list-item--summary"
        p={2}
        borderRadius={BORDER_RADIUS}
        boxShadow="sm"
        fontFamily="mono"
        fontSize="sm"
        lineHeight="1.2"
      >
        <VStack spacing={2} align="stretch" display={{ base: 'flex', md: 'none' }}>
          <HStack spacing={4} w="full" minW="0">
            <FontAwesomeIcon icon={faLayerGroup} flexShrink={0} />
            <Text className="explorer-home__block-height" flexShrink={0}>
              Summary
            </Text>
            <Text flex="1" textAlign="right" minW="0" isTruncated>
              #{GENESIS_HEIGHT} – #{summaryEndHeight}
            </Text>
          </HStack>
          {summaryHashLabel ? (
            <HStack spacing={1} className="explorer-home__list-time-row">
              <Text fontSize="sm" isTruncated>
                Hash {summaryHashLabel}
              </Text>
            </HStack>
          ) : null}
        </VStack>
        <HStack spacing={4} w="full" display={{ base: 'none', md: 'flex' }}>
          <FontAwesomeIcon icon={faLayerGroup} />
          <Text w="120px" className="explorer-home__block-height">
            Summary
          </Text>
          <Text w="280px">
            #{GENESIS_HEIGHT} – #{summaryEndHeight}
          </Text>
          <Text w="180px" isTruncated>
            {summaryHashLabel ? `Hash ${summaryHashLabel}` : 'Pruned history'}
          </Text>
        </HStack>
      </AsciiBox>
    </ListItem>
  );
}

export default SummaryListItem;
