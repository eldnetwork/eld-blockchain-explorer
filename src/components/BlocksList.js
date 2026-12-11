import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Heading,
  List,
  ListItem,
  Button,
  HStack,
  VStack,
  Text,
  Skeleton,
} from '@chakra-ui/react';
import AsciiBox from './AsciiBox';
import useBlocks, { BLOCKS_PER_PAGE } from '../hooks/useBlocks';
import useHistoryFloor from '../hooks/useHistoryFloor';
import { GENESIS_HEIGHT } from '../utils/historyFloor';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCube, faLayerGroup } from '@fortawesome/free-solid-svg-icons';
import { faClock } from '@fortawesome/free-regular-svg-icons';
import { BORDER_RADIUS } from '../utils/constants';

function formatSummaryHash(hash) {
  if (typeof hash !== 'string' || hash === '') return null;
  if (hash.length <= 16) return hash;
  return `${hash.slice(0, 8)}…${hash.slice(-6)}`;
}

function BlocksList() {
  const [page, setPage] = useState(1);
  const { blocks, totalPages, effectivePage, loading, error, isInitialLoad } = useBlocks(page);
  const { summary, summaryEndHeight } = useHistoryFloor();
  const navigate = useNavigate();

  // useBlocks clamps when the summary floor moves up; navigate from that page.
  const displayPage = totalPages > 0 ? effectivePage : page;
  const showSummaryRow =
    !isInitialLoad && summaryEndHeight != null && summaryEndHeight >= GENESIS_HEIGHT;
  const onOldestPage = totalPages === 0 || displayPage === totalPages;
  const summaryRowVisible = showSummaryRow && onOldestPage;

  const goToPrevious = () => {
    if (displayPage > 1) setPage(displayPage - 1);
  };

  const goToNext = () => {
    if (displayPage < totalPages) setPage(displayPage + 1);
  };

  const goToFirst = () => {
    if (totalPages > 0) setPage(1);
  };

  const goToLast = () => {
    if (totalPages > 0) setPage(totalPages);
  };

  const goToBlock = (height) => {
    navigate(`/block/${height}`);
  };

  const goToSummary = () => {
    navigate('/summary');
  };

  const formatDateTime = (dateTimeString) => {
    if (!dateTimeString) return '';
    return dateTimeString.replace('T', ' ').split('.')[0];
  };

  const pagerButtons = (
    <>
      <Button
        title="Newest blocks"
        className="explorer-home__pager-btn"
        onClick={goToFirst}
        disabled={displayPage <= 1 || loading || totalPages === 0}
        variant="ghost"
        fontFamily="mono"
        bg="transparent"
        border="none"
        _hover={{ bg: 'transparent', color: 'white' }}
        _active={{ bg: 'transparent' }}
        sx={{ borderRadius: `${BORDER_RADIUS} !important` }}
      >
        |&lt;
      </Button>
      <Button
        title="Newer blocks"
        className="explorer-home__pager-btn"
        onClick={goToPrevious}
        disabled={displayPage <= 1 || loading || totalPages === 0}
        variant="ghost"
        fontFamily="mono"
        bg="transparent"
        border="none"
        _hover={{ bg: 'transparent', color: 'white' }}
        _active={{ bg: 'transparent' }}
        sx={{ borderRadius: `${BORDER_RADIUS} !important` }}
      >
        &lt;&lt;
      </Button>
      <Button
        title="Older blocks"
        className="explorer-home__pager-btn"
        onClick={goToNext}
        disabled={displayPage >= totalPages || loading || totalPages === 0}
        variant="ghost"
        fontFamily="mono"
        bg="transparent"
        border="none"
        _hover={{ bg: 'transparent', color: 'white' }}
        _active={{ bg: 'transparent' }}
        sx={{ borderRadius: `${BORDER_RADIUS} !important` }}
      >
        &gt;&gt;
      </Button>
      <Button
        title="Oldest retained blocks"
        className="explorer-home__pager-btn"
        onClick={goToLast}
        disabled={displayPage >= totalPages || loading || totalPages === 0}
        variant="ghost"
        fontFamily="mono"
        bg="transparent"
        border="none"
        _hover={{ bg: 'transparent', color: 'white' }}
        _active={{ bg: 'transparent' }}
        sx={{ borderRadius: `${BORDER_RADIUS} !important` }}
      >
        &gt;|
      </Button>
    </>
  );

  if (error)
    return (
      <Box p={4} color="red.500">
        Error: {error}
      </Box>
    );
  if (!blocks.length && !loading && !isInitialLoad && !summaryRowVisible) {
    return <Box p={4}>No blocks found</Box>;
  }

  const summaryHashLabel = formatSummaryHash(summary?.summary_hash);

  return (
    <Box className="explorer-home__list explorer-home__list--blocks" mt={4}>
      <HStack
        className="explorer-home__list-header"
        mb={4}
        justify="space-between"
        align="baseline"
      >
        <Heading
          className="explorer-home__list-title"
          as="h2"
          size="lg"
          color="gray.700"
          lineHeight="1.2"
        >
          Blocks{' '}
          <Text className="explorer-home__list-meta" as="span" fontSize="sm" display="inline">
            {totalPages > 0 ? (
              <>
                (Page {displayPage} of {totalPages})
              </>
            ) : (
              <>(Page {displayPage})</>
            )}
          </Text>
        </Heading>
        <HStack className="explorer-home__pager" spacing={2}>
          {pagerButtons}
        </HStack>
      </HStack>
      <List
        className="explorer-home__list-body"
        spacing={3}
        mt={0}
        pt={0}
        style={{ marginTop: '-5px' }}
      >
        {isInitialLoad
          ? Array(BLOCKS_PER_PAGE)
              .fill(0)
              .map((_, index) => (
                <ListItem key={index} transition="all 0.2s">
                  <AsciiBox
                    className="explorer-home__list-item"
                    p={2}
                    borderRadius={BORDER_RADIUS}
                    boxShadow="sm"
                  >
                    <VStack spacing={2} align="stretch" display={{ base: 'flex', md: 'none' }}>
                      <HStack spacing={4} w="full" minW="0">
                        <Skeleton height="20px" width="20px" flexShrink={0} />
                        <Skeleton height="20px" width="100px" />
                        <Skeleton height="20px" width="100px" ml="auto" />
                      </HStack>
                      <HStack spacing={1}>
                        <Skeleton height="20px" width="20px" flexShrink={0} />
                        <Skeleton height="20px" width="180px" />
                      </HStack>
                    </VStack>
                    <HStack spacing={4} w="full" display={{ base: 'none', md: 'flex' }}>
                      <Skeleton height="20px" width="20px" />
                      <Skeleton height="20px" width="120px" />
                      <Skeleton height="20px" width="280px" />
                      <Skeleton height="20px" width="120px" />
                    </HStack>
                  </AsciiBox>
                </ListItem>
              ))
          : blocks.map((block) => (
              <ListItem
                key={block.header.height}
                onClick={() => goToBlock(block.header.height)}
                cursor="pointer"
                _hover={{ opacity: 0.8 }}
                transition="all 0.2s"
              >
                <AsciiBox
                  className="explorer-home__list-item"
                  p={2}
                  borderRadius={BORDER_RADIUS}
                  boxShadow="sm"
                  fontFamily="mono"
                  fontSize="sm"
                  lineHeight="1.2"
                >
                  <VStack spacing={2} align="stretch" display={{ base: 'flex', md: 'none' }}>
                    <HStack spacing={4} w="full" minW="0">
                      <FontAwesomeIcon icon={faCube} flexShrink={0} />
                      <Text className="explorer-home__block-height" flexShrink={0}>
                        #{block.header.height}
                      </Text>
                      <Text flex="1" textAlign="right" minW="0" isTruncated>
                        Tx Count: {block.num_txs}
                      </Text>
                    </HStack>
                    <HStack spacing={1} className="explorer-home__list-time-row">
                      <FontAwesomeIcon icon={faClock} color="grey" flexShrink={0} />
                      <Text fontSize="sm">{formatDateTime(block.header.time)}</Text>
                    </HStack>
                  </VStack>
                  <HStack spacing={4} w="full" display={{ base: 'none', md: 'flex' }}>
                    <FontAwesomeIcon icon={faCube} />
                    <Text w="120px" className="explorer-home__block-height">
                      #{block.header.height}
                    </Text>
                    <HStack spacing={1} w="280px">
                      <FontAwesomeIcon icon={faClock} color="grey" />
                      <Text isTruncated>{formatDateTime(block.header.time)}</Text>
                    </HStack>
                    <Text w="120px">Tx Count: {block.num_txs}</Text>
                  </HStack>
                </AsciiBox>
              </ListItem>
            ))}
        {summaryRowVisible ? (
          <ListItem
            key="chain-summary"
            onClick={goToSummary}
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
        ) : null}
      </List>
      <HStack
        className="explorer-home__pager explorer-home__pager--bottom"
        mt={4}
        justify="flex-end"
      >
        {pagerButtons}
      </HStack>
    </Box>
  );
}

export default BlocksList;
