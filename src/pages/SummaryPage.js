import { Box, HStack, Text, Link } from '@chakra-ui/react';
import { Link as RouterLink } from 'react-router-dom';
import SummaryWidget from '../components/SummaryWidget';
import './ExplorerDataPages.css';

/** Full-page view of the Tendermint summary header. */
function SummaryPage() {
  return (
    <Box className="explorer-page">
      <HStack className="explorer-page__crumbs" spacing={4}>
        <Link as={RouterLink} to="/" className="explorer-page__crumb-link">
          ← Explorer
        </Link>
        <Text className="explorer-page__crumb-sep">Summary</Text>
      </HStack>
      <SummaryWidget />
    </Box>
  );
}

export default SummaryPage;
