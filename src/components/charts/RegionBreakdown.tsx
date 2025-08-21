'use client';

import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  useColorModeValue,
} from '@chakra-ui/react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { formatUsd } from '../../lib/utils/formatting';

interface RegionBreakdownProps {
  regionBreakdown: Array<{ region: string; cost: number; percentage: number }>;
}

const COLORS = ['#3182ce', '#38a169', '#d69e2e', '#e53e3e', '#805ad5', '#f56565'];

const RegionBreakdown: React.FC<RegionBreakdownProps> = ({ regionBreakdown }) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  // Process data: sort by cost, take top 3, sum the rest as "Other"
  const processedData = React.useMemo(() => {
    if (regionBreakdown.length <= 3) {
      return regionBreakdown;
    }

    const sorted = [...regionBreakdown].sort((a, b) => b.cost - a.cost);
    const top3 = sorted.slice(0, 3);
    const otherCost = sorted.slice(3).reduce((sum, region) => sum + region.cost, 0);
    const totalCost = regionBreakdown.reduce((sum, region) => sum + region.cost, 0);
    
    if (otherCost > 0) {
      return [
        ...top3,
        {
          region: 'Other',
          cost: otherCost,
          percentage: (otherCost / totalCost) * 100
        }
      ];
    }
    
    return top3;
  }, [regionBreakdown]);

  const CustomTooltip = ({ active, payload }: { 
    active?: boolean; 
    payload?: Array<{ payload: { region: string; cost: number; percentage: number } }> 
  }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <Box
          bg="white"
          p={3}
          borderRadius="md"
          border="1px solid"
          borderColor="gray.200"
          shadow="lg"
        >
          <Text fontWeight="bold" mb={1}>
            {data.region}
          </Text>
          <Text color="blue.600">
            Cost: {formatUsd(data.cost)}
          </Text>
          <Text color="gray.600" fontSize="sm">
            {data.percentage.toFixed(1)}% of total
          </Text>
        </Box>
      );
    }
    return null;
  };

  if (processedData.length === 0) {
    return (
      <Box
        bg={bgColor}
        p={6}
        borderRadius="lg"
        border="1px solid"
        borderColor={borderColor}
        shadow="sm"
      >
        <VStack spacing={4}>
          <Text fontSize="lg" fontWeight="bold" color="gray.800">
            By Region
          </Text>
          <Text color="gray.500" textAlign="center">
            No regional data available
          </Text>
        </VStack>
      </Box>
    );
  }

  // If only one region, show centered label
  if (processedData.length === 1) {
    const region = processedData[0];
    return (
      <Box
        bg={bgColor}
        p={6}
        borderRadius="lg"
        border="1px solid"
        borderColor={borderColor}
        shadow="sm"
      >
        <VStack spacing={4} align="stretch">
          <Text fontSize="lg" fontWeight="bold" color="gray.800" textAlign="center">
            By Region
          </Text>
          
          <Box textAlign="center" py={8}>
            <Text fontSize="2xl" fontWeight="bold" color="blue.600">
              100% {region.region}
            </Text>
            <Text fontSize="lg" color="gray.600" mt={2}>
              {formatUsd(region.cost)}
            </Text>
          </Box>
        </VStack>
      </Box>
    );
  }

  return (
    <Box
      bg={bgColor}
      p={6}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
      shadow="sm"
    >
      <VStack spacing={4} align="stretch">
        <Text fontSize="lg" fontWeight="bold" color="gray.800" textAlign="center">
          By Region
        </Text>
        
        <HStack spacing={6} align="flex-start">
          {/* Pie Chart */}
          <Box flex="1">
            <ResponsiveContainer width="100%" height={200}>
              <PieChart>
                <Pie
                  data={processedData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={false} // Disable inner labels for better readability
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="cost"
                >
                  {processedData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} />
              </PieChart>
            </ResponsiveContainer>
          </Box>
          
          {/* Legend */}
          <Box flex="1">
            <VStack spacing={2} align="stretch" fontSize="sm">
              {processedData.map((region, index) => (
                <HStack key={region.region} spacing={2}>
                  <Box
                    w={3}
                    h={3}
                    borderRadius="full"
                    bg={COLORS[index % COLORS.length]}
                  />
                  <Text color="gray.700" fontWeight="medium" flex="1" noOfLines={1}>
                    {region.region}
                  </Text>
                  <Text color="gray.600" textAlign="right" fontSize="xs">
                    {formatUsd(region.cost)}
                  </Text>
                  <Text color="gray.500" fontSize="xs" minW="35px" textAlign="right">
                    ({region.percentage.toFixed(1)}%)
                  </Text>
                </HStack>
              ))}
            </VStack>
          </Box>
        </HStack>
      </VStack>
    </Box>
  );
};

export default RegionBreakdown; 