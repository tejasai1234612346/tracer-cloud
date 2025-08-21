'use client';

import React, { useState, useMemo } from 'react';
import {
  Box,
  Container,
  Grid,
  GridItem,
  VStack,
  HStack,
  Text,
  Spinner,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  useColorModeValue,
  Badge,
  Icon,
} from '@chakra-ui/react';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Server,
  Target,
  Zap
} from 'lucide-react';
import { useCostOverview, TimeGranularity } from '../../hooks/useCostOverview';
import { useInstances } from '../../hooks/useInstances';
import CostTrend from '../../components/charts/CostTrend';
import ProjectionGauge from '../../components/summary/ProjectionGauge';
import AnomalyList from '../../components/anomalies/AnomalyList';
import RegionBreakdown from '../../components/charts/RegionBreakdown';
import TopDriversCard from '../../components/summary/TopDriversCard';
import { formatUsd } from '../../lib/utils/formatting';
import { calculatePotentialSavings } from '../../lib/utils/sharedCalculations';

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

  const getTrendIcon = () => {
    if (!deltaPct || !Icon) return null;
    if (deltaPct > 0) return <Icon size={16} color="red.500" />;
    if (deltaPct < 0) return <Icon size={16} color="green.500" />;
    return null;
  };



  return (
    <Box
      bg={bgColor}
      p={6}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
      shadow="sm"
      position="relative"
    >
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
                {getTrendIcon()}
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
    </Box>
  );
};

export default function DashboardPage() {
  const [period, setPeriod] = useState<TimeGranularity>('7d');
  const bgColor = useColorModeValue('gray.50', 'gray.900');
  
  const { data: costOverview, isLoading, error, refetch } = useCostOverview(period);
  const { data: instancesData } = useInstances({});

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

  if (error) {
    return (
      <Container maxW="container.xl" py={8}>
        <Alert status="error">
          <AlertIcon />
          <AlertTitle>Error loading dashboard</AlertTitle>
          <AlertDescription>
            Failed to load cost overview data. Please try refreshing the page.
          </AlertDescription>
        </Alert>
      </Container>
    );
  }

  return (
    <Box bg={bgColor} minH="100vh" py={8}>
      <Container maxW="container.xl">
        <VStack spacing={8} align="stretch">
          {/* Page Header */}
          <Box>
            <Text fontSize="3xl" fontWeight="bold" color="gray.800" mb={2}>
              Live Cloud Cost Overview
            </Text>
            <Text color="gray.600">
              Real-time cost monitoring and anomaly detection for your cloud infrastructure
            </Text>
          </Box>

          {/* Top Row - Enhanced KPI Cards */}
          <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }} gap={6}>
            <GridItem>
              <EnhancedKpiCard
                label="Total Cost"
                value={costOverview?.totalCost || 0}
                sublabel={period === '24h' ? 'Last 24 hours' : period === '7d' ? 'Last 7 days' : 'Last 30 days'}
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
              {isLoading ? (
                <Box
                  bg="white"
                  p={6}
                  borderRadius="lg"
                  border="1px solid"
                  borderColor="gray.200"
                  shadow="sm"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  height="400px"
                >
                  <Spinner size="xl" />
                </Box>
              ) : (
                <CostTrend
                  trend24h={costOverview?.trend24h || []}
                  trend7d={costOverview?.trend7d || []}
                  anomalies={costOverview?.anomalies || []}
                  period={period}
                  onPeriodChange={handlePeriodChange}
                  onRefresh={handleRefresh}
                />
              )}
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
                total={costOverview?.totalCost || 0}
              />
            </GridItem>
          </Grid>

          {/* Fourth Row - Enhanced Recent Instances */}
          <Box
            bg="white"
            p={6}
            borderRadius="lg"
            border="1px solid"
            borderColor="gray.200"
            shadow="sm"
          >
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
          </Box>

          {/* Footer */}
          <Box textAlign="center" py={4}>
            <Text fontSize="sm" color="gray.500">
              Last updated: {costOverview?.lastUpdated ? new Date(costOverview.lastUpdated).toLocaleString() : 'Never'} • 
              Source: {costOverview ? 'AWS Cost Explorer' : 'Mock data (AWS not configured)'}
            </Text>
          </Box>
        </VStack>
      </Container>
    </Box>
  );
} 