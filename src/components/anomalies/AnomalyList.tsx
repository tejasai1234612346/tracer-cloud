'use client';

import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Badge,
  Button,
  useColorModeValue,
} from '@chakra-ui/react';
import { Anomaly } from '../../hooks/useCostOverview';
import { formatUsd } from '../../lib/utils/formatting';

interface AnomalyListProps {
  anomalies: Anomaly[];
}

const AnomalyList: React.FC<AnomalyListProps> = ({ anomalies }) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'red';
      case 'med': return 'orange';
      case 'low': return 'yellow';
      default: return 'gray';
    }
  };

  const getSeverityText = (severity: string) => {
    switch (severity) {
      case 'high': return 'High';
      case 'med': return 'Medium';
      case 'low': return 'Low';
      default: return 'Unknown';
    }
  };

  const getSuggestion = (anomaly: Anomaly) => {
    switch (anomaly.driver.type) {
      case 'instance':
        return 'Downsize / Stop during off-hours';
      case 'team':
        return 'Tag enforcement / schedule policy';
      case 'region':
        return 'Review regional costs / consider consolidation';
      default:
        return 'Investigate cost drivers';
    }
  };

  const handleViewInInstances = (anomaly: Anomaly) => {
    // Use window.location for client-side navigation
    let query = '';
    
    switch (anomaly.driver.type) {
      case 'instance':
        if (anomaly.driver.id) {
          query = `?instanceId=${anomaly.driver.id}`;
        }
        break;
      case 'team':
        query = `?team=${encodeURIComponent(anomaly.driver.name)}`;
        break;
      case 'region':
        query = `?region=${encodeURIComponent(anomaly.driver.name)}`;
        break;
    }
    
    window.location.href = `/instances${query}`;
  };

  if (anomalies.length === 0) {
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
            Cost Anomalies
          </Text>
          <Text color="gray.500" textAlign="center">
            No anomalies detected in the current period.
            <br />
            All costs are within normal ranges.
          </Text>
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
        <Text fontSize="lg" fontWeight="bold" color="gray.800">
          Top Cost Anomalies
        </Text>
        
        <VStack spacing={3} align="stretch">
          {anomalies.map((anomaly, index) => (
            <Box
              key={index}
              p={4}
              borderRadius="md"
              border="1px solid"
              borderColor="gray.200"
              bg="gray.50"
            >
              <HStack justify="space-between" mb={2}>
                <HStack spacing={2}>
                  <Badge colorScheme={getSeverityColor(anomaly.severity)} size="sm">
                    {getSeverityText(anomaly.severity)}
                  </Badge>
                  <Text fontSize="sm" color="gray.600">
                    {new Date(anomaly.timestamp).toLocaleString()}
                  </Text>
                </HStack>
                <Text fontWeight="bold" color="red.600">
                  {formatUsd(anomaly.cost)}
                </Text>
              </HStack>
              
              <VStack spacing={2} align="stretch">
                <Text fontSize="sm" color="gray.700">
                  <strong>Driver:</strong> {anomaly.driver.name} ({anomaly.driver.type})
                </Text>
                
                <Text fontSize="sm" color="gray.600">
                  <strong>Suggestion:</strong> {getSuggestion(anomaly)}
                </Text>
                
                <Button
                  size="sm"
                  colorScheme="blue"
                  variant="outline"
                  onClick={() => handleViewInInstances(anomaly)}
                  alignSelf="flex-start"
                >
                  View in Instances
                </Button>
              </VStack>
            </Box>
          ))}
        </VStack>
        
        <Text fontSize="xs" color="gray.500" textAlign="center">
          Click &ldquo;View in Instances&rdquo; to investigate specific drivers
        </Text>
      </VStack>
    </Box>
  );
};

export default AnomalyList; 