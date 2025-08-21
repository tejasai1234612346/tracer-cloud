'use client';

import React from 'react';
import {
  Box,
  VStack,
  Text,
  Progress,
  Badge,
  useColorModeValue,
  Tooltip,
} from '@chakra-ui/react';
import { formatUsd } from '../../lib/utils/formatting';

interface ProjectionGaugeProps {
  projectedMonthlySpend: number;
  budget: number;
  variance: number;
  variancePct: number;
  isOnTrack: boolean;
}

const ProjectionGauge: React.FC<ProjectionGaugeProps> = ({
  projectedMonthlySpend,
  budget,
  variance,
  variancePct,
  isOnTrack,
}) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  
  // Calculate budget and status
  const budgetPercentage = budget > 0 ? (projectedMonthlySpend / budget) * 100 : 100;
  const daysLeft = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() - new Date().getDate();
  
  const getStatusColor = () => {
    if (isOnTrack) return 'green';
    if (variancePct <= 20) return 'orange';
    return 'red';
  };
  
  const getStatusText = () => {
    if (isOnTrack) return 'On Track';
    if (variancePct <= 20) return 'Approaching Limit';
    return 'Over Budget';
  };
  
  const getStatusBadge = () => {
    if (isOnTrack) return 'green';
    if (variancePct <= 20) return 'orange';
    return 'red';
  };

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
          Projected Monthly Spend
        </Text>
        
        {/* Gauge visualization */}
        <Box position="relative" textAlign="center" mb={4}>
          <Progress
            value={Math.min(budgetPercentage, 100)}
            colorScheme={getStatusColor()}
            size="lg"
            borderRadius="full"
            height="12px"
            mb={4}
          />
          
          {/* Budget info below progress bar */}
          <VStack spacing={2}>
            <Text fontSize="3xl" fontWeight="bold" color={getStatusColor()}>
              {formatUsd(projectedMonthlySpend)}
            </Text>
            <Text fontSize="sm" color="gray.600">
              of {formatUsd(budget)} budget
            </Text>
          </VStack>
        </Box>
        
        {/* Status badge */}
        <Box textAlign="center" mb={3}>
          <Badge colorScheme={getStatusBadge()} size="lg" px={4} py={2} borderRadius="full">
            {getStatusText()}
          </Badge>
        </Box>
        
        {/* Additional info */}
        <VStack spacing={2} fontSize="sm" color="gray.600">
          {!isOnTrack ? (
            <>
              <Text color="red.500" fontWeight="medium">
                Over by {formatUsd(variance)} ({variancePct.toFixed(1)}%)
              </Text>
              {daysLeft > 0 && (
                <Text color="red.500" fontSize="xs">
                  ⚠ Over budget in {daysLeft} days at current burn
                </Text>
              )}
            </>
          ) : (
            <Text color="green.500" fontWeight="medium">
              ✓ Projected spend within budget
            </Text>
          )}
          
          <Tooltip 
            label="Projected = daily burn × days in month. Variance vs current month-to-date."
            placement="top"
          >
            <Text fontSize="xs" color="blue.500" cursor="help" textDecoration="underline" _hover={{ color: 'blue.600' }}>
              ℹ How this is calculated
            </Text>
          </Tooltip>
        </VStack>
      </VStack>
    </Box>
  );
};

export default ProjectionGauge; 