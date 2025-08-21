'use client';

import React from 'react';
import {
  Box,
  Container,
  Grid,
  GridItem,
  Heading,
  Text,
  VStack,
  Badge,
} from '@chakra-ui/react';
import { mockDashboardSummary } from '../data/mockData';
import EC2InstanceTable from './instances/EC2InstanceTable';

const Dashboard: React.FC = () => {
  return (
    <Box bg="gray.50" minH="100vh" py={6}>
      <Container maxW="7xl">
        {/* Header */}
        <VStack spacing={6} align="stretch" mb={8}>
          <Box>
            <Heading size="2xl" color="brand.600" mb={2}>
              Tracer Cloud Observability
            </Heading>
            <Text fontSize="lg" color="gray.600">
              EC2 cost waste visualization and cloud infrastructure monitoring for bioinformaticians
            </Text>
          </Box>

          {/* Summary Cards */}
          <Grid templateColumns="repeat(auto-fit, minmax(200px, 1fr))" gap={4}>
            <GridItem>
              <Box bg="white" p={6} borderRadius="lg" boxShadow="sm" border="1px solid" borderColor="gray.200">
                <VStack spacing={2} align="start">
                  <Text fontSize="sm" color="gray.500" fontWeight="medium">
                    Total Instances
                  </Text>
                  <Text fontSize="3xl" fontWeight="bold" color="brand.600">
                    {mockDashboardSummary.totalInstances}
                  </Text>
                  <Badge colorScheme="green" variant="subtle">
                    {mockDashboardSummary.runningInstances} Running
                  </Badge>
                </VStack>
              </Box>
            </GridItem>

            <GridItem>
              <Box bg="white" p={6} borderRadius="lg" boxShadow="sm" border="1px solid" borderColor="gray.200">
                <VStack spacing={2} align="start">
                  <Text fontSize="sm" color="gray.500" fontWeight="medium">
                    Total Cost
                  </Text>
                  <Text fontSize="3xl" fontWeight="bold" color="gray.700">
                    ${mockDashboardSummary.totalCost.toFixed(2)}
                  </Text>
                  <Text fontSize="sm" color="gray.500">
                    This period
                  </Text>
                </VStack>
              </Box>
            </GridItem>

            <GridItem>
              <Box bg="white" p={6} borderRadius="lg" boxShadow="sm" border="1px solid" borderColor="gray.200">
                <VStack spacing={2} align="start">
                  <Text fontSize="sm" color="gray.500" fontWeight="medium">
                    Daily Burn Rate
                  </Text>
                  <Text fontSize="3xl" fontWeight="bold" color="warning.500">
                    ${mockDashboardSummary.dailyBurnRate.toFixed(2)}
                  </Text>
                  <Text fontSize="sm" color="gray.500">
                    Per day
                  </Text>
                </VStack>
              </Box>
            </GridItem>

            <GridItem>
              <Box bg="white" p={6} borderRadius="lg" boxShadow="sm" border="1px solid" borderColor="gray.200">
                <VStack spacing={2} align="start">
                  <Text fontSize="sm" color="gray.500" fontWeight="medium">
                    Potential Savings
                  </Text>
                  <Text fontSize="3xl" fontWeight="bold" color="success.500">
                    ${mockDashboardSummary.potentialSavings.toFixed(2)}
                  </Text>
                  <Text fontSize="sm" color="gray.500">
                    Waste reduction
                  </Text>
                </VStack>
              </Box>
            </GridItem>
          </Grid>
        </VStack>

        {/* Main Dashboard Content */}
        <Grid templateColumns="1fr 300px" gap={6}>
          <GridItem>
            <VStack spacing={6} align="stretch">
              {/* Placeholder for components */}
              <Box bg="white" p={6} borderRadius="lg" boxShadow="sm" border="1px solid" borderColor="gray.200">
                <Text fontSize="lg" fontWeight="medium">Live Cost Overview - Coming Soon</Text>
              </Box>
              
              {/* EC2 Instance Table */}
              <EC2InstanceTable />
              
              <Box bg="white" p={6} borderRadius="lg" boxShadow="sm" border="1px solid" borderColor="gray.200">
                <Text fontSize="lg" fontWeight="medium">Cost Attribution Panel - Coming Soon</Text>
              </Box>
            </VStack>
          </GridItem>

          {/* Right Sidebar - Filters */}
          <GridItem>
            <Box bg="white" p={6} borderRadius="lg" boxShadow="sm" border="1px solid" borderColor="gray.200">
              <Text fontSize="lg" fontWeight="medium">Filter Panel - Coming Soon</Text>
            </Box>
          </GridItem>
        </Grid>
      </Container>
    </Box>
  );
};

export default Dashboard; 