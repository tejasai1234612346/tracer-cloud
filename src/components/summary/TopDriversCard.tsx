'use client';
import { Box, VStack, HStack, Text, Progress } from '@chakra-ui/react';
import { formatUsd } from '../../lib/utils/formatting';

type TopDriversProps = {
  total: number;
  topRegion?: { name: string; cost: number };
  topInstance?: { name: string; cost: number };
  topTeam?: { name: string; cost: number };
};

export default function TopDriversCard({ total, topRegion, topInstance, topTeam }: TopDriversProps) {
  const Item = ({ label, item }: { label: string; item?: { name: string; cost: number } }) => {
    const pct = total > 0 && item ? Math.round((item.cost / total) * 100) : 0;
    return (
      <Box>
        <HStack justify="space-between" mb={1}>
          <Text fontSize="sm" color="gray.700">{label}</Text>
          {item && <Text fontSize="sm" fontWeight="medium">{formatUsd(item.cost)} • {pct}%</Text>}
        </HStack>
        <Progress value={pct} size="sm" borderRadius="md" />
        <Text fontSize="xs" color="gray.600" mt={1}>
          {item ? item.name : '—'}
        </Text>
      </Box>
    );
  };

  return (
    <Box bg="white" p={6} borderRadius="lg" border="1px solid" borderColor="gray.200" shadow="sm">
      <VStack align="stretch" spacing={4}>
        <Text fontSize="lg" fontWeight="bold" color="gray.800">Top Cost Drivers</Text>
        <Item label="Region" item={topRegion} />
        <Item label="Team" item={topTeam} />
        <Item label="Instance" item={topInstance} />
      </VStack>
    </Box>
  );
} 