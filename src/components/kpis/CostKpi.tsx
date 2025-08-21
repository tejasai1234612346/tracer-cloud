'use client';

import React from 'react';
import {
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatArrow,
  Box,
  Badge,
} from '@chakra-ui/react';
import { formatUsd } from '../../lib/utils/formatting';

interface CostKpiProps {
  label: string;
  value: number;
  sublabel?: string;
  deltaPct?: number;
  deltaLabel?: string;           // NEW
  intent?: 'good' | 'bad' | 'neutral';
  badge?: string;
  badgeColor?: string;
}

const CostKpi: React.FC<CostKpiProps> = ({
  label,
  value,
  sublabel,
  deltaPct,
  deltaLabel,
  intent = 'neutral',
  badge,
  badgeColor = 'blue',
}) => {
  const getDeltaColor = () => {
    if (intent === 'good') return 'green.500';
    if (intent === 'bad') return 'red.500';
    return 'gray.500';
  };

  const getDeltaIcon = () => {
    if (!deltaPct) return undefined;
    if (intent === 'good') return 'decrease';
    if (intent === 'bad') return 'increase';
    return deltaPct > 0 ? 'increase' : 'decrease';
  };

  return (
    <Box
      bg="white"
      p={6}
      borderRadius="lg"
      border="1px solid"
      borderColor="gray.200"
      shadow="sm"
      position="relative"
    >
      {badge && (
        <Badge
          colorScheme={badgeColor}
          position="absolute"
          top={3}
          right={3}
          fontSize="xs"
        >
          {badge}
        </Badge>
      )}
      
      <Stat>
        <StatLabel color="gray.600" fontSize="sm" mb={2}>
          {label}
        </StatLabel>
        
        <StatNumber fontSize="2xl" fontWeight="bold" color="gray.800">
          {formatUsd(value)}
        </StatNumber>
        
        {sublabel && (
          <StatHelpText color="gray.500" fontSize="xs" mb={1}>
            {sublabel}
          </StatHelpText>
        )}
        
        {deltaPct !== undefined && (
          <StatHelpText color={getDeltaColor()} fontSize="sm" display="flex" alignItems="center">
            <StatArrow type={getDeltaIcon()} />
            {Math.abs(deltaPct).toFixed(1)}%
            {deltaLabel ? ` ${deltaLabel}` : ' vs previous period'}
          </StatHelpText>
        )}
      </Stat>
    </Box>
  );
};

export default CostKpi; 