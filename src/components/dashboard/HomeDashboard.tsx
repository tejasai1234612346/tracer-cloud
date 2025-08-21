'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Card,
  CardBody,
  VStack,
  HStack,
  Text,
  Spinner,
  Grid,
  GridItem,
  Badge,
  useColorModeValue,
  Icon,
} from '@chakra-ui/react';
import { 
  Server, 
  DollarSign, 
  TrendingUp, 
  TrendingDown,
  AlertTriangle,
  Zap,
  Target,
} from 'lucide-react';

import { useDashboard } from '../../hooks/useDashboard';
import { useCostOverview, TimeGranularity } from '../../hooks/useCostOverview';
import { useInstances } from '../../hooks/useInstances';
import { formatUsd } from '../../lib/utils/formatting';
import { calculatePotentialSavings } from '../../lib/utils/sharedCalculations';
import CostTrend from '../charts/CostTrend';
import ProjectionGauge from '../summary/ProjectionGauge';
import AnomalyList from '../anomalies/AnomalyList';
import RegionBreakdown from '../charts/RegionBreakdown';
import TopDriversCard from '../summary/TopDriversCard';

// Mini sparkline component for instance cost trends
const InstanceSparkline: React.FC<{ data: number[] }> = ({ data }) => {
  if (!data || data.length < 2) return null;
  
  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;
  
  const points = data.map((value, index) => {
    const x = (index / (data.length - 1)) * 40;
    const y = 20 - ((value - min) / range) * 20;
    return `${x},${y}`;
  }).join(' ');
  
  return (
    <svg width="50" height="20" viewBox="0 0 50 20">
      <polyline
        fill="none"
        stroke="currentColor"
        strokeWidth="1"
        points={points}
        className="text-blue-500"
      />
    </svg>
  );
};

// Enhanced KPI Card with trend indicator
const EnhancedKpiCard: React.FC<{
  label: string;
  value: number;
  sublabel?: string;
  deltaPct?: number;
  deltaLabel?: string;
  intent?: 'good' | 'bad' | 'neutral';
  badge?: string;
  badgeColor?: string;
  icon?: React.ComponentType<{ size?: number; color?: string }>;
}> = ({ 
  label, 
  value, 
  sublabel, 
  deltaPct, 
  deltaLabel, 
  intent = 'neutral',
  badge,
  badgeColor,
  icon: Icon
}) => {
  const bgColor = useColorModeValue('white', 'gray.700');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  
  const getIntentColor = () => {
    switch (intent) {
      case 'good': return 'green.500';
      case 'bad': return 'red.500';
      default: return 'gray.500';
    }
  };

  const TrendIcon = deltaPct && deltaPct > 0 ? TrendingUp : deltaPct && deltaPct < 0 ? TrendingDown : null;

  return (
    <Card bg={bgColor} border="1px solid" borderColor={borderColor} shadow="sm">
      <CardBody>
        <VStack align="stretch" spacing={3}>
          <HStack justify="space-between">
            <Text fontSize="sm" color="gray.600" fontWeight="medium">
              {label}
            </Text>
            {Icon && <Icon size={20} color={getIntentColor()} />}
          </HStack>
          
          <Text fontSize="2xl" fontWeight="bold" color="gray.800">
            {formatUsd(value)}
          </Text>
          
          {sublabel && (
            <Text fontSize="sm" color="gray.600">
              {sublabel}
            </Text>
          )}
          
          {(deltaPct !== undefined || badge) && (
            <HStack justify="space-between" align="center">
              {deltaPct !== undefined && (
                <HStack spacing={1}>
                  {TrendIcon && <TrendIcon size={16} color={getIntentColor()} />}
                  <Text fontSize="sm" color={getIntentColor()} fontWeight="medium">
                    {deltaPct > 0 ? '+' : ''}{deltaPct.toFixed(1)}%
                  </Text>
                  {deltaLabel && (
                    <Text fontSize="xs" color="gray.500">
                      {deltaLabel}
                    </Text>
                  )}
                </HStack>
              )}
              
              {badge && (
                <Badge colorScheme={badgeColor as 'green' | 'red' | 'blue' | 'gray'} size="sm">
                  {badge}
                </Badge>
              )}
            </HStack>
          )}
        </VStack>
      </CardBody>
    </Card>
  );
};

const HomeDashboard: React.FC = () => {
  const [isHydrated, setIsHydrated] = useState(false);
  const [period, setPeriod] = useState<TimeGranularity>('24h');
  
  const { isLoading: dashboardLoading, error: dashboardError } = useDashboard();
  const { data: costOverview, isLoading: costLoading, error: costError, refetch } = useCostOverview(period);
  const { data: instancesData } = useInstances({});

  // Debug: Log the costOverview data to see what's available
  console.log('Dashboard costOverview:', costOverview);
  console.log('Dashboard instancesData:', instancesData);

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  const cardBgColor = useColorModeValue('white', 'gray.700');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const bgColor = useColorModeValue('gray.50', 'gray.900');

  const handlePeriodChange = (newPeriod: TimeGranularity) => {
    setPeriod(newPeriod);
  };

  const handleRefresh = () => {
    refetch();
  };

  // Calculate potential savings from instances (memoized)
  const potentialSavings = useMemo(() => {
    return instancesData?.data ? calculatePotentialSavings(instancesData.data) : 0;
  }, [instancesData?.data]);

  // Find top opportunity instance (memoized)
  const topOpportunity = useMemo(() => {
    return instancesData?.data?.reduce((top, instance) => {
      if (instance.wasteScore && (!top || (top.wasteScore && instance.wasteScore > top.wasteScore))) {
        return instance;
      }
      return top;
    }, null as typeof instancesData.data[0] | null);
  }, [instancesData?.data]);

  // Calculate budget vs actual metrics
  const budgetMetrics = useMemo(() => {
    const budget = costOverview?.budget || 0;
    const projected = costOverview?.projectedMonthlySpend || 0;
    const variance = projected - budget;
    const variancePct = budget > 0 ? (variance / budget) * 100 : 0;
    const isOnTrack = projected <= budget;
    
    return { budget, projected, variance, variancePct, isOnTrack };
  }, [costOverview]);

  // Generate mock sparkline data for instances
  const generateSparklineData = (instance: { costPerHour: number }) => {
    const baseCost = instance.costPerHour * 24;
    return Array.from({ length: 7 }, () => 
      baseCost * (0.8 + Math.random() * 0.4)
    );
  };

  if (!isHydrated) {
    return (
      <Box bg={bgColor} minH="100vh" py={6}>
        <Box maxW="7xl" mx="auto" px={6}>
          <Card bg={cardBgColor} border="1px solid" borderColor={borderColor} shadow="sm">
            <CardBody py={12}>
              <VStack spacing={6} align="center">
                <Spinner size="lg" color="#280883" />
              </VStack>
            </CardBody>
          </Card>
        </Box>
      </Box>
    );
  }

  const isLoading = dashboardLoading || costLoading;
  const error = dashboardError || costError;

  if (isLoading) {
    return (
      <Box bg={bgColor} minH="100vh" py={6}>
        <Box maxW="7xl" mx="auto" px={6}>
          <Card bg={cardBgColor} border="1px solid" borderColor={borderColor} shadow="sm">
            <CardBody py={12}>
              <VStack spacing={6} align="center">
                <Spinner size="xl" color="#280883" thickness="4px" />
                <VStack spacing={2} align="center">
                  <Text fontSize="lg" fontWeight="semibold" color="gray.800">
                    Loading Dashboard
                  </Text>
                  <Text fontSize="sm" color="gray.600">
                    Fetching real-time data from your cloud infrastructure...
                  </Text>
                </VStack>
              </VStack>
            </CardBody>
          </Card>
        </Box>
      </Box>
    );
  }

  if (error) {
    return (
      <Box bg={bgColor} minH="100vh" py={6}>
        <Box maxW="7xl" mx="auto" px={6}>
          <Card bg={cardBgColor} border="1px solid" borderColor={borderColor} shadow="sm">
            <CardBody py={8}>
              <VStack spacing={4} align="center">
                <Icon as={AlertTriangle} size={48} color="red.500" />
                <Text fontSize="lg" fontWeight="semibold" color="red.600">
                  Failed to load dashboard
                </Text>
                <Text fontSize="sm" color="gray.600" textAlign="center">
                  {error instanceof Error ? error.message : 'An error occurred while loading the dashboard'}
                </Text>
              </VStack>
            </CardBody>
          </Card>
        </Box>
      </Box>
    );
  }

  return (
    <Box bg={bgColor} minH="100vh" py={8}>
      <Box maxW="7xl" mx="auto" px={6}>
        <VStack spacing={8} align="stretch">
          {/* Page Header */}
          <Box>
            <Text fontSize="3xl" fontWeight="bold" color="gray.800" mb={2}>
              Live Cloud Cost Overview
            </Text>
            <Text color="gray.600" mb={6}>
              Real-time cost monitoring and anomaly detection for your cloud infrastructure
            </Text>
          </Box>

          {/* Top Row - Enhanced KPI Cards */}
          <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }} gap={6}>
            <GridItem>
              <EnhancedKpiCard
                label="Total Cost"
                value={costOverview?.totalCost30d || 0}
                sublabel="Last 30 days"
                deltaPct={costOverview?.periodChangePct}
                deltaLabel="vs prior period"
                intent={costOverview?.periodChangePct && costOverview.periodChangePct > 0 ? 'bad' : 'good'}
                icon={DollarSign}
              />
            </GridItem>
            
            <GridItem>
              <EnhancedKpiCard
                label="Daily Burn Rate"
                value={costOverview?.dailyBurnRate || 0}
                sublabel="vs 7d average"
                deltaPct={costOverview?.burnChangePct}
                intent={costOverview?.burnChangePct && costOverview.burnChangePct > 0 ? 'bad' : 'good'}
                icon={TrendingUp}
              />
            </GridItem>
            
            <GridItem>
              <EnhancedKpiCard
                label="Projected Month End"
                value={costOverview?.projectedMonthEnd || 0}
                sublabel={`Budget: ${formatUsd(budgetMetrics.budget)}`}
                badge={budgetMetrics.isOnTrack ? 'On Track' : 'Over Budget'}
                badgeColor={budgetMetrics.isOnTrack ? 'green' : 'red'}
                intent={budgetMetrics.isOnTrack ? 'good' : 'bad'}
                icon={Target}
              />
            </GridItem>
            
            <GridItem>
              <EnhancedKpiCard
                label="Potential Savings"
                value={potentialSavings}
                sublabel={topOpportunity ? `Top opportunity: ${topOpportunity.name || topOpportunity.id}` : 'Based on waste analysis'}
                intent="good"
                icon={Zap}
              />
            </GridItem>
          </Grid>

          {/* Updated timestamp */}
          <Box textAlign="right">
            <Text fontSize="sm" color="gray.500">
              Updated: {costOverview?.lastUpdated ? new Date(costOverview.lastUpdated).toLocaleString() : 'Never'}
            </Text>
          </Box>

          {/* Second Row - Chart and Projection Gauge */}
          <Grid templateColumns={{ base: '1fr', lg: '2fr 1fr' }} gap={6}>
            <GridItem>
              <CostTrend
                trend24h={costOverview?.trend24h || []}
                trend7d={costOverview?.trend7d || []}
                anomalies={costOverview?.anomalies || []}
                period={period}
                onPeriodChange={handlePeriodChange}
                onRefresh={handleRefresh}
              />
            </GridItem>
            
            <GridItem>
              <VStack spacing={6} align="stretch">
                <ProjectionGauge
                  projectedMonthlySpend={costOverview?.projectedMonthlySpend || 0}
                  budget={budgetMetrics.budget}
                  variance={budgetMetrics.variance}
                  variancePct={budgetMetrics.variancePct}
                  isOnTrack={budgetMetrics.isOnTrack}
                />
                
                <RegionBreakdown
                  regionBreakdown={costOverview?.regionBreakdown || []}
                />
              </VStack>
            </GridItem>
          </Grid>

          {/* Third Row - Anomalies and Top Drivers */}
          <Grid templateColumns={{ base: '1fr', lg: '1fr 1fr' }} gap={6}>
            <GridItem>
              <AnomalyList
                anomalies={costOverview?.anomalies || []}
              />
            </GridItem>
            
            <GridItem>
              <TopDriversCard
                topRegion={costOverview?.topRegion}
                topInstance={costOverview?.topInstance}
                topTeam={costOverview?.topTeam}
                total={costOverview?.totalCost30d || 0}
              />
            </GridItem>
          </Grid>

          {/* Fourth Row - Enhanced Recent Instances */}
          <Card bg={cardBgColor} border="1px solid" borderColor={borderColor} shadow="sm">
            <CardBody>
              <VStack spacing={4} align="stretch">
                <HStack justify="space-between">
                  <Text fontSize="lg" fontWeight="bold" color="gray.800">
                    Recent Instances
                  </Text>
                  <Badge colorScheme="blue" size="sm">
                    {instancesData?.data?.length || 0} instances
                  </Badge>
                </HStack>
                
                {instancesData?.data && instancesData.data.length > 0 ? (
                  <VStack spacing={3} align="stretch">
                    {[...instancesData.data]
                      .sort((a, b) => (b.costPerHour - a.costPerHour))
                      .slice(0, 5)
                      .map((instance) => (
                        <Box
                          key={instance.id}
                          p={4}
                          borderRadius="md"
                          border="1px solid"
                          borderColor="gray.200"
                          bg="gray.50"
                          _hover={{ bg: 'gray.100' }}
                          transition="background 0.2s"
                        >
                          <HStack justify="space-between" align="flex-start">
                            <VStack align="start" spacing={2} flex="1">
                              <HStack spacing={2}>
                                <Text fontWeight="medium" fontSize="sm">
                                  {instance.name || instance.id}
                                </Text>
                                <Badge 
                                  colorScheme={instance.state === 'running' ? 'green' : 'gray'} 
                                  size="sm"
                                >
                                  {instance.state}
                                </Badge>
                              </HStack>
                              
                              <HStack spacing={3} fontSize="xs" color="gray.600">
                                <Text>{instance.instanceType}</Text>
                                <Text>•</Text>
                                <Text>{instance.region}</Text>
                                {instance.team && (
                                  <>
                                    <Text>•</Text>
                                    <Badge size="xs" colorScheme="blue">
                                      {instance.team}
                                    </Badge>
                                  </>
                                )}
                              </HStack>
                              
                              <HStack spacing={4} fontSize="xs">
                                <HStack spacing={1}>
                                  <Text color="gray.500">CPU:</Text>
                                  <Text fontWeight="medium">
                                    {Math.round((instance.cpuUtilization || 0) * 100)}%
                                  </Text>
                                </HStack>
                                <HStack spacing={1}>
                                  <Text color="gray.500">Memory:</Text>
                                  <Text fontWeight="medium">
                                    {Math.round((instance.memoryUtilization || 0) * 100)}%
                                  </Text>
                                </HStack>
                                {instance.wasteScore && (
                                  <HStack spacing={1}>
                                    <Text color="gray.500">Waste:</Text>
                                    <Text fontWeight="medium" color="red.500">
                                      {instance.wasteScore}%
                                    </Text>
                                  </HStack>
                                )}
                              </HStack>
                            </VStack>
                            
                            <VStack align="end" spacing={2}>
                              <VStack align="end" spacing={0}>
                                <Text fontSize="sm" fontWeight="bold">
                                  {formatUsd(instance.costPerHour * 24)}
                                </Text>
                                <Text fontSize="xs" color="gray.600">per day</Text>
                              </VStack>
                              
                              <InstanceSparkline data={generateSparklineData(instance)} />
                            </VStack>
                          </HStack>
                        </Box>
                      ))}
                  </VStack>
                ) : (
                  <Box textAlign="center" py={8}>
                    <Icon as={Server} size={48} color="gray.300" mb={4} />
                    <Text color="gray.500" fontSize="lg">
                      No instances found
                    </Text>
                    <Text color="gray.400" fontSize="sm">
                      Start by launching some EC2 instances to see cost data
                    </Text>
                  </Box>
                )}
              </VStack>
            </CardBody>
          </Card>

          {/* Footer */}
          <Box textAlign="center" py={4}>
            <Text fontSize="sm" color="gray.500">
              Last updated: {costOverview?.lastUpdated ? new Date(costOverview.lastUpdated).toLocaleString() : 'Never'} • 
              Source: {costOverview ? 'AWS Cost Explorer' : 'Mock data (AWS not configured)'}
            </Text>
          </Box>
        </VStack>
      </Box>
    </Box>
  );
};

export default HomeDashboard; 