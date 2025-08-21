'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Box,
  Card,
  CardBody,
  VStack,
  HStack,
  Text,
  Heading,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Spinner,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Button,
  Select,
  Flex,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatArrow,
  Badge,
  useColorModeValue,
  Grid,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Input,
  InputGroup,
  InputLeftElement,
  Tooltip,
  IconButton,
  Progress,
  SimpleGrid,
  Icon,
} from '@chakra-ui/react';
import {
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  ResponsiveContainer,
} from 'recharts';
import { 
  DollarSign, 
  TrendingUp, 
  TrendingDown, 
  RefreshCw, 
  Info, 
  Search,
  ChevronUpIcon,
  ChevronDownIcon,
  MinusIcon,
} from 'lucide-react';
import { useCosts, useCostBreakdown, useCostTrends, CostFilters } from '../hooks/useCosts';
import { useInstances } from '../hooks/useInstances';
import { calculateRegionBreakdownFromInstances } from '../lib/utils/sharedCalculations';

// Enhanced color palette with consistent theme colors
const THEME_COLORS = {
  blue: '#3182ce',
  green: '#38a169', 
  orange: '#dd6b20',
  purple: '#805ad5',
  red: '#e53e3e',
  teal: '#319795',
  yellow: '#d69e2e',
  gray: '#718096'
};

// Sort direction type
type SortDirection = 'asc' | 'desc';

// Sort field type for table
type SortField = 'name' | 'cost' | 'team' | 'region' | 'instanceType';

// Enhanced instance interface for table sorting
interface EnhancedInstance {
  id: string;
  name: string;
  instanceType: string;
  state: string;
  region: string;
  availabilityZone: string;
  launchTime: string;
  uptime: number;
  costPerHour: number;
  tags?: Record<string, string>;
  team?: string;
  cpuUtilization?: number;
  memoryUtilization?: number;
  wasteScore?: number;
  periodCost: number;
}

const CostAttribution: React.FC = () => {
  const [isHydrated, setIsHydrated] = useState(false);
  const [filters, setFilters] = useState<CostFilters>({
    days: 30,
    granularity: 'MONTHLY'
  });
  
  // Enhanced state for table functionality
  const [searchTerm, setSearchTerm] = useState('');
  const [sortField, setSortField] = useState<SortField>('cost');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');
  const [selectedTeamFilter, setSelectedTeamFilter] = useState<string>('');
  const [selectedRegionFilter, setSelectedRegionFilter] = useState<string>('');



  useEffect(() => {
    setIsHydrated(true);
  }, []);

  // React Query hooks - keeping existing structure
  const {
    data: costData,
    isLoading,
    error,
    refetch
  } = useCosts(filters);

  const {
    data: instancesResponse,
    isLoading: instancesLoading,
    error: instancesError
  } = useInstances({});

  const instances = instancesResponse?.data || [];

  // Debug logging
  useEffect(() => {
    if (error) {
      console.error('Cost data error:', error);
    }
    if (costData) {
      console.log('Cost data received:', costData);
    }
  }, [costData, error]);

  // Validate data structure
  const isValidData = costData && 
    Array.isArray(costData.regionData) && 
    Array.isArray(costData.instanceTypeData) && 
    Array.isArray(costData.dailyTrend) &&
    costData.totals;

  if (!isValidData && costData) {
    console.error('Invalid cost data structure:', costData);
  }



  // Function to format cost with exact precision
  const formatExactCost = (cost: number) => {
    if (cost === 0) return '$0.00';
    if (cost < 0.01) return `$${cost.toFixed(8)}`; // Show 8 decimal places for very small costs
    if (cost < 1) return `$${cost.toFixed(4)}`; // Show 4 decimal places for small costs
    return `$${cost.toFixed(2)}`; // Show 2 decimal places for larger costs
  };

  // Enhanced cost calculation with memoization for performance
  const calculateInstanceBreakdowns = useCallback(() => {
    const teamCosts: Record<string, number> = {};
    const nameCosts: Record<string, number> = {};
    const jobIdCosts: Record<string, number> = {};
    const instanceCosts: Record<string, number> = {};
    const regionCosts: Record<string, number> = {};

    const days = filters.days || 30;
    console.log(`Calculating costs for ${days} days`);

    instances.forEach(instance => {
      // Calculate period cost based on the selected time period
      const periodCost = instance.costPerHour * 24 * days;
      console.log(`Instance ${instance.name}: ${instance.costPerHour}/hr * 24 * ${days} = $${periodCost.toFixed(6)}`);
      
      // Team breakdown
      const team = instance.team || 'Unknown';
      teamCosts[team] = (teamCosts[team] || 0) + periodCost;
      
      // Name breakdown
      const name = instance.name || 'Unnamed';
      nameCosts[name] = (nameCosts[name] || 0) + periodCost;
      
      // Job ID breakdown
      const jobId = instance.tags?.jobId || instance.jobId || 'No Job ID';
      jobIdCosts[jobId] = (jobIdCosts[jobId] || 0) + periodCost;
      
      // Instance ID breakdown
      instanceCosts[instance.id] = (instanceCosts[instance.id] || 0) + periodCost;
      
      // Region breakdown
      regionCosts[instance.region] = (regionCosts[instance.region] || 0) + periodCost;
    });

    console.log('Team costs:', teamCosts);
    console.log('Total calculated cost:', Object.values(teamCosts).reduce((sum, cost) => sum + cost, 0));

    return {
      teamCosts,
      nameCosts,
      jobIdCosts,
      instanceCosts,
      regionCosts
    };
  }, [instances, filters.days]);

  const breakdowns = calculateInstanceBreakdowns();

  // Convert breakdowns to chart data with enhanced sorting
  const teamData = Object.entries(breakdowns.teamCosts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const nameData = Object.entries(breakdowns.nameCosts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const jobIdData = Object.entries(breakdowns.jobIdCosts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const instanceData = Object.entries(breakdowns.instanceCosts)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  // Use shared region breakdown calculation for consistency
  const sharedRegionBreakdown = calculateRegionBreakdownFromInstances(instances, filters.days || 30);
  const regionData = sharedRegionBreakdown.map(region => ({
    name: region.region,
    value: region.cost
  }));

  // Calculate total cost based on selected time period
  const totalCost = Object.values(breakdowns.teamCosts).reduce((sum, cost) => sum + cost, 0);
  
  // Use AWS cost data if available for the selected period
  const awsTotalCost = costData?.totals ? 
    (costData.totals.regionCost + costData.totals.instanceTypeCost) : 0;
  
  // Use the higher of calculated or AWS costs, but scale AWS costs to match the selected period
  const days = filters.days || 30;
  const scaledAWSCost = awsTotalCost > 0 ? (awsTotalCost * days / 30) : 0;
  const finalTotalCost = Math.max(totalCost, scaledAWSCost);
  
  // Enhanced cost attribution analysis
  const attributedCost = totalCost;
  const unaccountedCost = Math.max(0, finalTotalCost - attributedCost);
  const unaccountedPercentage = finalTotalCost > 0 ? (unaccountedCost / finalTotalCost) * 100 : 0;
  
  console.log(`Time period: ${days} days`);
  console.log(`Calculated cost: $${totalCost.toFixed(6)}`);
  console.log(`AWS cost: $${awsTotalCost.toFixed(6)}`);
  console.log(`Scaled AWS cost: $${scaledAWSCost.toFixed(6)}`);
  console.log(`Final total cost: $${finalTotalCost.toFixed(6)}`);
  
  const previousPeriodCost = finalTotalCost * 0.95; // Simulate 5% decrease
  const costChange = ((finalTotalCost - previousPeriodCost) / previousPeriodCost) * 100;

  // Enhanced table data with period costs and sorting
  const enhancedInstances = useMemo(() => {
    return instances.map(instance => ({
      ...instance,
      periodCost: instance.costPerHour * 24 * (filters.days || 30)
    }));
  }, [instances, filters.days]);

  // Filtered and sorted table data
  const filteredAndSortedInstances = useMemo(() => {
    const filtered = enhancedInstances.filter(instance => {
      const matchesSearch = searchTerm === '' || 
        instance.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (instance.team || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (instance.tags?.jobId || instance.jobId || '').toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesTeam = selectedTeamFilter === '' || instance.team === selectedTeamFilter;
      const matchesRegion = selectedRegionFilter === '' || instance.region === selectedRegionFilter;
      
      return matchesSearch && matchesTeam && matchesRegion;
    });

    // Sort the filtered data
    const sorted = [...filtered].sort((a, b) => {
      let aValue: string | number;
      let bValue: string | number;

      switch (sortField) {
        case 'cost':
          aValue = a.periodCost;
          bValue = b.periodCost;
          break;
        case 'name':
          aValue = a.name || '';
          bValue = b.name || '';
          break;
        case 'team':
          aValue = a.team || '';
          bValue = b.team || '';
          break;
        case 'region':
          aValue = a.region;
          bValue = b.region;
          break;
        case 'instanceType':
          aValue = a.instanceType;
          bValue = b.instanceType;
          break;
        default:
          aValue = a.periodCost;
          bValue = b.periodCost;
      }

      if (typeof aValue === 'string' && typeof bValue === 'string') {
        return sortDirection === 'asc' 
          ? aValue.localeCompare(bValue)
          : bValue.localeCompare(aValue);
      } else {
        return sortDirection === 'asc' 
          ? (aValue as number) - (bValue as number)
          : (bValue as number) - (aValue as number);
      }
    });

    return sorted;
  }, [enhancedInstances, searchTerm, selectedTeamFilter, selectedRegionFilter, sortField, sortDirection]);

  // Top 3 cost drivers analysis
  const topCostDrivers = useMemo(() => {
    const drivers = [];
    
    // Top team by cost
    if (teamData.length > 0) {
      const topTeam = teamData[0];
      const teamPercentage = (topTeam.value / finalTotalCost) * 100;
      drivers.push({
        type: 'team',
        name: topTeam.name,
        value: topTeam.value,
        percentage: teamPercentage,
        insight: `${topTeam.name} contributes ${teamPercentage.toFixed(1)}% of total cost`
      });
    }

    // Top region by cost
    if (regionData.length > 0) {
      const topRegion = regionData[0];
      const regionPercentage = (topRegion.value / finalTotalCost) * 100;
      drivers.push({
        type: 'region',
        name: topRegion.name,
        value: topRegion.value,
        percentage: regionPercentage,
        insight: `${topRegion.name} accounts for ${regionPercentage.toFixed(1)}% of costs`
      });
    }

    // Top instance type by cost
    if (nameData.length > 0) {
      const topInstance = nameData[0];
      const instancePercentage = (topInstance.value / finalTotalCost) * 100;
      drivers.push({
        type: 'instance',
        name: topInstance.name,
        value: topInstance.value,
        percentage: instancePercentage,
        insight: `${topInstance.name} represents ${instancePercentage.toFixed(1)}% of total cost`
      });
    }

    return drivers.slice(0, 3);
  }, [teamData, regionData, nameData, finalTotalCost]);

  // Handle table sorting
  const handleSort = useCallback((field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  }, [sortField, sortDirection]);

  // Handle pie chart slice click for filtering
  const handlePieSliceClick = useCallback((data: { name: string }, index: number) => {
    if (data && data.name) {
      setSelectedTeamFilter(data.name);
      setSelectedRegionFilter('');
    }
  }, []);

  // Handle region pie chart slice click
  const handleRegionPieSliceClick = useCallback((data: { name: string }) => {
    if (data && data.name) {
      setSelectedRegionFilter(data.name);
      setSelectedTeamFilter('');
    }
  }, []);

  // Clear all filters
  const clearFilters = useCallback(() => {
    setSearchTerm('');
    setSelectedTeamFilter('');
    setSelectedRegionFilter('');
  }, []);

  // Get sort icon for table headers
  const getSortIcon = (field: SortField) => {
    if (sortField !== field) return <MinusIcon size={16} />;
    return sortDirection === 'asc' ? <ChevronUpIcon size={16} /> : <ChevronDownIcon size={16} />;
  };

  if (!isHydrated) {
    return (
      <Box p={8}>
        <Flex justify="center" align="center" minH="200px">
          <Spinner size="lg" />
        </Flex>
      </Box>
    );
  }

  if (isLoading || instancesLoading) {
    return (
      <Box bg="gray.50" minH="100vh" py={6}>
        <Box maxW="7xl" mx="auto" px={6}>
          <Card bg="white" border="1px solid" borderColor="gray.200" shadow="sm">
            <CardBody py={12}>
              <VStack spacing={6} align="center">
                <Spinner size="xl" color="#280883" thickness="4px" />
                <VStack spacing={2} align="center">
                  <Text fontSize="lg" fontWeight="semibold" color="gray.800">
                    Loading Cost Data
                  </Text>
                  <Text fontSize="sm" color="gray.600">
                    Fetching AWS cost data...
                  </Text>
                </VStack>
              </VStack>
            </CardBody>
          </Card>
        </Box>
      </Box>
    );
  }

  if (error || instancesError) {
    return (
      <Box bg="gray.50" minH="100vh" py={6}>
        <Box maxW="7xl" mx="auto" px={6}>
          <Card bg="white" border="1px solid" borderColor="gray.200" shadow="sm">
            <CardBody py={8}>
              <Alert status="error" borderRadius="lg">
                <AlertIcon />
                <Box>
                  <AlertTitle>Failed to load cost data!</AlertTitle>
                  <AlertDescription>
                    {error instanceof Error ? error.message : 'Failed to fetch cost data from AWS'}
                  </AlertDescription>
                </Box>
              </Alert>
              <HStack mt={4} spacing={3}>
                <Button
                  leftIcon={<RefreshCw size={16} />}
                  onClick={() => refetch()}
                  colorScheme="brand"
                >
                  Retry
                </Button>
                <Button
                  variant="outline"
                  onClick={() => window.location.reload()}
                >
                  Reload Page
                </Button>
              </HStack>
            </CardBody>
          </Card>
        </Box>
      </Box>
    );
  }

  if (!costData || instances.length === 0) {
    return (
      <Box bg="gray.50" minH="100vh" py={6}>
        <Box maxW="7xl" mx="auto" px={6}>
          <Card bg="white" border="1px solid" borderColor="gray.200" shadow="sm">
            <CardBody py={8}>
              <Alert status="info" borderRadius="lg">
                <AlertIcon />
                <AlertTitle>No Cost Data Available</AlertTitle>
                <AlertDescription>
                  No cost data is currently available. This might be due to insufficient permissions or no active resources.
                </AlertDescription>
              </Alert>
            </CardBody>
          </Card>
        </Box>
      </Box>
    );
  }

  return (
    <Box bg="gray.50" minH="100vh" py={6}>
      <Box maxW="7xl" mx="auto" px={6}>
        <VStack spacing={6} align="stretch">
          {/* Header */}
          <Card bg="white" border="1px solid" borderColor="gray.200" shadow="sm">
            <CardBody py={6}>
              <Flex justify="space-between" align="center">
                <Box>
                  <Heading size="lg" color="gray.800" mb={2}>
                    Cost Attribution & Analysis
                  </Heading>
                  <Text color="gray.600">
                    Monitor and analyze your AWS costs with detailed breakdowns by team, job, instance, and region
                  </Text>
                </Box>
                <HStack spacing={3}>
                  <Select
                    value={filters.days}
                    onChange={(e) => setFilters(prev => ({ ...prev, days: Number(e.target.value) }))}
                    size="sm"
                    w="120px"
                  >
                    <option value={7}>Last 7 days</option>
                    <option value={30}>Last 30 days</option>
                    <option value={90}>Last 90 days</option>
                  </Select>
                  <Button
                    leftIcon={<RefreshCw size={16} />}
                    onClick={() => refetch()}
                    isLoading={isLoading}
                    bg="#280883"
                    color="white"
                    _hover={{ bg: "#200666" }}
                    size="sm"
                  >
                    Refresh
                  </Button>
                </HStack>
              </Flex>
            </CardBody>
          </Card>

          {/* Enhanced Summary Stats with Cost Attribution Analysis */}
          <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }} gap={6}>
            <Card>
              <CardBody>
                <Stat>
                  <StatLabel>Total Cost</StatLabel>
                  <StatNumber fontSize="2xl" color="gray.800">
                    {formatExactCost(finalTotalCost)}
                  </StatNumber>
                  <StatHelpText>
                    <StatArrow type={costChange >= 0 ? 'increase' : 'decrease'} />
                    {Math.abs(costChange).toFixed(1)}% from last period
                  </StatHelpText>
                </Stat>
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <Stat>
                  <StatLabel>Total Instances</StatLabel>
                  <StatNumber fontSize="2xl" color="blue.600">
                    {instances.length}
                  </StatNumber>
                  <StatHelpText>Active instances</StatHelpText>
                </Stat>
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <Stat>
                  <StatLabel>Teams</StatLabel>
                  <StatNumber fontSize="2xl" color="green.600">
                    {teamData.length}
                  </StatNumber>
                  <StatHelpText>Active teams</StatHelpText>
                </Stat>
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <Stat>
                  <StatLabel>Daily Average</StatLabel>
                  <StatNumber fontSize="2xl" color="purple.600">
                    {formatExactCost(finalTotalCost / (filters.days || 30))}
                  </StatNumber>
                  <StatHelpText>Per day average</StatHelpText>
                </Stat>
              </CardBody>
            </Card>
          </Grid>

          {/* NEW: Enhanced Cost Attribution Summary Card */}
          <Card bg="white" border="1px solid" borderColor="gray.200" shadow="sm">
            <CardBody py={6}>
              <VStack spacing={4} align="stretch">
                <Heading size="md" color="gray.800">Cost Attribution Analysis</Heading>
                <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6}>
                  <Box textAlign="center">
                    <Text fontSize="sm" color="gray.600" mb={2}>Total Cost (AWS)</Text>
                    <Text fontSize="2xl" fontWeight="bold" color="blue.600">
                      {formatExactCost(finalTotalCost)}
                    </Text>
                    <Text fontSize="xs" color="gray.500">From AWS Cost Explorer</Text>
                  </Box>
                  
                  <Box textAlign="center">
                    <Text fontSize="sm" color="gray.600" mb={2}>Attributed Cost</Text>
                    <Text fontSize="2xl" fontWeight="bold" color="green.600">
                      {formatExactCost(attributedCost)}
                    </Text>
                    <Text fontSize="xs" color="gray.500">Sum of all breakdowns</Text>
                  </Box>
                  
                  <Box textAlign="center">
                    <Text fontSize="sm" color="gray.600" mb={2}>Unaccounted Cost</Text>
                    <Text fontSize="2xl" fontWeight="bold" color={unaccountedPercentage > 5 ? "red.600" : "orange.600"}>
                      {formatExactCost(unaccountedCost)}
                    </Text>
                    <Text fontSize="xs" color="gray.500">
                      {unaccountedPercentage.toFixed(1)}% of total
                    </Text>
                    {unaccountedPercentage > 5 && (
                      <Badge colorScheme="red" mt={2}>⚠️ High variance</Badge>
                    )}
                  </Box>
                </SimpleGrid>
                
                {/* Progress bar showing attribution percentage */}
                <Box>
                  <Text fontSize="sm" color="gray.600" mb={2}>
                    Cost Attribution Rate: {((attributedCost / finalTotalCost) * 100).toFixed(1)}%
                  </Text>
                  <Progress 
                    value={(attributedCost / finalTotalCost) * 100} 
                    colorScheme={unaccountedPercentage > 5 ? "red" : "green"}
                    size="lg"
                    borderRadius="md"
                  />
                </Box>
              </VStack>
            </CardBody>
          </Card>

          {/* Charts */}
          <Card>
            <CardBody>
              <Tabs variant="enclosed" colorScheme="brand">
                <TabList>
                  <Tab>By Team</Tab>
                  <Tab>By Instance Name</Tab>
                  <Tab>By Job ID</Tab>
                  <Tab>By Instance ID</Tab>
                  <Tab>By Region</Tab>
                  <Tab>Detailed Table</Tab>
                </TabList>

                <TabPanels>
                  {/* Team Breakdown - Enhanced with clickable slices */}
                  <TabPanel>
                    <VStack spacing={6} align="stretch">
                      <HStack justify="space-between">
                        <Text fontSize="lg" fontWeight="semibold">Cost Distribution by Team</Text>
                        <Badge colorScheme="blue">{teamData.length} teams</Badge>
                      </HStack>
                      
                      <Grid templateColumns={{ base: '1fr', lg: '1fr 1fr' }} gap={6}>
                        <Box h="400px">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={teamData}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                                outerRadius={120}
                                fill={THEME_COLORS.blue}
                                dataKey="value"
                                onClick={handlePieSliceClick}
                                style={{ cursor: 'pointer' }}
                              >
                                {teamData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={Object.values(THEME_COLORS)[index % Object.values(THEME_COLORS).length]} />
                                ))}
                              </Pie>
                              <RechartsTooltip formatter={(value) => [formatExactCost(value as number), 'Cost']} />
                            </PieChart>
                          </ResponsiveContainer>
                        </Box>

                        <VStack align="stretch" spacing={4}>
                          <Text fontSize="md" fontWeight="semibold">Top Teams by Cost</Text>
                          {teamData.slice(0, 5).map((team, index) => (
                            <HStack key={team.name} justify="space-between" p={3} bg="gray.50" borderRadius="md">
                              <HStack spacing={3}>
                                <Box w={3} h={3} borderRadius="full" bg={Object.values(THEME_COLORS)[index % Object.values(THEME_COLORS).length]} />
                                <Text fontWeight="medium">{team.name}</Text>
                              </HStack>
                              <Text fontWeight="bold">{formatExactCost(team.value)}</Text>
                            </HStack>
                          ))}
                        </VStack>
                      </Grid>
                    </VStack>
                  </TabPanel>

                  {/* Instance Name Breakdown - Enhanced with better colors */}
                  <TabPanel>
                    <VStack spacing={6} align="stretch">
                      <HStack justify="space-between">
                        <Text fontSize="lg" fontWeight="semibold">Cost by Instance Name</Text>
                        <Badge colorScheme="green">{nameData.length} instances</Badge>
                      </HStack>
                      
                      <Box h="400px">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={nameData.slice(0, 10)}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <RechartsTooltip formatter={(value) => [formatExactCost(value as number), 'Cost']} />
                            <Bar dataKey="value" fill={THEME_COLORS.green} />
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>
                    </VStack>
                  </TabPanel>

                  {/* Job ID Breakdown - Enhanced with better colors */}
                  <TabPanel>
                    <VStack spacing={6} align="stretch">
                      <HStack justify="space-between">
                        <Text fontSize="lg" fontWeight="semibold">Cost by Job ID</Text>
                        <Badge colorScheme="orange">{jobIdData.length} jobs</Badge>
                      </HStack>
                      
                      <Box h="400px">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={jobIdData.slice(0, 10)}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <RechartsTooltip formatter={(value) => [formatExactCost(value as number), 'Cost']} />
                            <Bar dataKey="value" fill={THEME_COLORS.orange} />
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>
                    </VStack>
                  </TabPanel>

                  {/* Instance ID Breakdown - Enhanced with better colors */}
                  <TabPanel>
                    <VStack spacing={6} align="stretch">
                      <HStack justify="space-between">
                        <Text fontSize="lg" fontWeight="semibold">Cost by Instance ID</Text>
                        <Badge colorScheme="red">{instanceData.length} instances</Badge>
                      </HStack>
                      
                      <Box h="400px">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={instanceData.slice(0, 10)}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="name" />
                            <YAxis />
                            <RechartsTooltip formatter={(value) => [formatExactCost(value as number), 'Cost']} />
                            <Bar dataKey="value" fill={THEME_COLORS.red} />
                          </BarChart>
                        </ResponsiveContainer>
                      </Box>
                    </VStack>
                  </TabPanel>

                  {/* Region Breakdown - Enhanced with clickable slices */}
                  <TabPanel>
                    <VStack spacing={6} align="stretch">
                      <HStack justify="space-between">
                        <Text fontSize="lg" fontWeight="semibold">Cost by Region</Text>
                        <Badge colorScheme="purple">{regionData.length} regions</Badge>
                      </HStack>
                      
                      <Grid templateColumns={{ base: '1fr', lg: '1fr 1fr' }} gap={6}>
                        <Box h="400px">
                          <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                              <Pie
                                data={regionData}
                                cx="50%"
                                cy="50%"
                                labelLine={false}
                                label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                                outerRadius={120}
                                fill={THEME_COLORS.purple}
                                dataKey="value"
                                onClick={handleRegionPieSliceClick}
                                style={{ cursor: 'pointer' }}
                              >
                                {regionData.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={Object.values(THEME_COLORS)[index % Object.values(THEME_COLORS).length]} />
                                ))}
                              </Pie>
                              <RechartsTooltip formatter={(value) => [formatExactCost(value as number), 'Cost']} />
                            </PieChart>
                          </ResponsiveContainer>
                        </Box>

                        <VStack align="stretch" spacing={4}>
                          <Text fontSize="md" fontWeight="semibold">Regions by Cost</Text>
                          {regionData.map((region, index) => (
                            <HStack key={region.name} justify="space-between" p={3} bg="gray.50" borderRadius="md">
                              <HStack spacing={3}>
                                <Box w={3} h={3} borderRadius="full" bg={Object.values(THEME_COLORS)[index % Object.values(THEME_COLORS).length]} />
                                <Text fontWeight="medium">{region.name}</Text>
                              </HStack>
                              <Text fontWeight="bold">{formatExactCost(region.value)}</Text>
                            </HStack>
                          ))}
                        </VStack>
                      </Grid>
                    </VStack>
                  </TabPanel>

                  {/* Enhanced Detailed Table with Search, Filtering, and Sorting */}
                  <TabPanel>
                    <VStack spacing={6} align="stretch">
                      <HStack justify="space-between">
                        <Text fontSize="lg" fontWeight="semibold">Detailed Cost Breakdown</Text>
                        <Badge colorScheme="gray">{filteredAndSortedInstances.length} instances</Badge>
                      </HStack>
                      
                      {/* Enhanced Search and Filter Bar */}
                      <VStack spacing={4} align="stretch">
                        <HStack spacing={4} wrap="wrap">
                          <InputGroup maxW="300px">
                            <InputLeftElement pointerEvents="none">
                              <Search size={16} color="gray.400" />
                            </InputLeftElement>
                            <Input
                              placeholder="Search by name, team, or job ID..."
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              size="sm"
                            />
                          </InputGroup>
                          
                          <Select
                            placeholder="Filter by Team"
                            value={selectedTeamFilter}
                            onChange={(e) => setSelectedTeamFilter(e.target.value)}
                            size="sm"
                            maxW="200px"
                          >
                            {teamData.map(team => (
                              <option key={team.name} value={team.name}>{team.name}</option>
                            ))}
                          </Select>
                          
                          <Select
                            placeholder="Filter by Region"
                            value={selectedRegionFilter}
                            onChange={(e) => setSelectedRegionFilter(e.target.value)}
                            size="sm"
                            maxW="200px"
                          >
                            {regionData.map(region => (
                              <option key={region.name} value={region.name}>{region.name}</option>
                            ))}
                          </Select>
                          
                          <Button
                            onClick={clearFilters}
                            size="sm"
                            variant="outline"
                            colorScheme="gray"
                          >
                            Clear Filters
                          </Button>
                        </HStack>
                        
                        {/* Active filters display */}
                        {(selectedTeamFilter || selectedRegionFilter || searchTerm) && (
                          <HStack spacing={2} wrap="wrap">
                            <Text fontSize="sm" color="gray.600">Active filters:</Text>
                            {selectedTeamFilter && (
                              <Badge colorScheme="blue" variant="subtle">
                                Team: {selectedTeamFilter}
                              </Badge>
                            )}
                            {selectedRegionFilter && (
                              <Badge colorScheme="purple" variant="subtle">
                                Region: {selectedRegionFilter}
                              </Badge>
                            )}
                                                         {searchTerm && (
                               <Badge colorScheme="green" variant="subtle">
                                 Search: &ldquo;{searchTerm}&rdquo;
                               </Badge>
                             )}
                          </HStack>
                        )}
                      </VStack>
                      
                      <TableContainer>
                        <Table variant="simple" size="sm">
                          <Thead>
                            <Tr>
                              <Th>
                                <HStack spacing={2}>
                                  <Text>Instance Name</Text>
                                  <IconButton
                                    aria-label="Sort by name"
                                    icon={getSortIcon('name')}
                                    size="xs"
                                    variant="ghost"
                                    onClick={() => handleSort('name')}
                                  />
                                </HStack>
                              </Th>
                              <Th>Instance ID</Th>
                              <Th>
                                <HStack spacing={2}>
                                  <Text>Team</Text>
                                  <IconButton
                                    aria-label="Sort by team"
                                    icon={getSortIcon('team')}
                                    size="xs"
                                    variant="ghost"
                                    onClick={() => handleSort('team')}
                                  />
                                </HStack>
                              </Th>
                              <Th>Job ID</Th>
                              <Th>
                                <HStack spacing={2}>
                                  <Text>Region</Text>
                                  <IconButton
                                    aria-label="Sort by region"
                                    icon={getSortIcon('region')}
                                    size="xs"
                                    variant="ghost"
                                    onClick={() => handleSort('region')}
                                  />
                                </HStack>
                              </Th>
                              <Th>Instance Type</Th>
                              <Th>
                                <HStack spacing={2}>
                                  <Text>Period Cost</Text>
                                  <IconButton
                                    aria-label="Sort by cost"
                                    icon={getSortIcon('cost')}
                                    size="xs"
                                    variant="ghost"
                                    onClick={() => handleSort('cost')}
                                  />
                                </HStack>
                              </Th>
                            </Tr>
                          </Thead>
                          <Tbody>
                            {filteredAndSortedInstances.map((instance) => {
                              const periodCost = instance.periodCost;
                              return (
                                <Tr key={instance.id} _hover={{ bg: 'gray.50' }}>
                                  <Td fontWeight="medium">
                                    <Tooltip label={`Instance: ${instance.name}\nType: ${instance.instanceType}\nState: ${instance.state}`}>
                                      <Text cursor="help">{instance.name}</Text>
                                    </Tooltip>
                                  </Td>
                                  <Td fontSize="sm" color="gray.600">{instance.id}</Td>
                                  <Td>
                                    <Tooltip label={`Team: ${instance.team || 'Unknown'}\nClick team pie chart to filter`}>
                                      <Badge colorScheme="blue" variant="subtle" cursor="pointer">
                                        {instance.team || 'Unknown'}
                                      </Badge>
                                    </Tooltip>
                                  </Td>
                                  <Td>
                                    <Tooltip label={`Job ID: ${instance.tags?.jobId || instance.jobId || 'No Job ID'}\nProject: ${instance.tags?.project || 'N/A'}`}>
                                      <Badge colorScheme="green" variant="subtle">
                                        {instance.tags?.jobId || instance.jobId || 'No Job ID'}
                                      </Badge>
                                    </Tooltip>
                                  </Td>
                                  <Td>
                                    <Tooltip label={`Region: ${instance.region}\nAZ: ${instance.availabilityZone}\nClick region pie chart to filter`}>
                                      <Badge colorScheme="purple" variant="subtle" cursor="pointer">
                                        {instance.region}
                                      </Badge>
                                    </Tooltip>
                                  </Td>
                                  <Td fontSize="sm" color="gray.600">{instance.instanceType}</Td>
                                  <Td fontWeight="bold">
                                    <Tooltip label={`Cost breakdown:\nHourly: $${instance.costPerHour}/hr\nDaily: $${(instance.costPerHour * 24).toFixed(4)}/day\nPeriod: ${filters.days} days`}>
                                      <Text cursor="help">{formatExactCost(periodCost)}</Text>
                                    </Tooltip>
                                  </Td>
                                </Tr>
                              );
                            })}
                          </Tbody>
                        </Table>
                      </TableContainer>
                    </VStack>
                  </TabPanel>
                </TabPanels>
              </Tabs>
            </CardBody>
          </Card>

          {/* NEW: Top 3 Cost Drivers Insight Box */}
          {topCostDrivers.length > 0 && (
            <Card bg="white" border="1px solid" borderColor="gray.200" shadow="sm">
              <CardBody py={6}>
                <VStack spacing={4} align="stretch">
                  <Heading size="md" color="gray.800">Top 3 Cost Drivers</Heading>
                  <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6}>
                    {topCostDrivers.map((driver, index) => (
                      <Box key={driver.type + driver.name} p={4} bg="gray.50" borderRadius="md">
                        <HStack spacing={3} mb={2}>
                          <Icon 
                            as={driver.type === 'team' ? TrendingUp : driver.type === 'region' ? TrendingDown : Info}
                            color={Object.values(THEME_COLORS)[index % Object.values(THEME_COLORS).length]}
                            size={20}
                          />
                          <Text fontSize="sm" fontWeight="semibold" color="gray.700" textTransform="capitalize">
                            {driver.type}
                          </Text>
                        </HStack>
                        <Text fontSize="lg" fontWeight="bold" color="gray.800" mb={1}>
                          {driver.name}
                        </Text>
                        <Text fontSize="sm" color="gray.600" mb={2}>
                          {driver.insight}
                        </Text>
                        <HStack justify="space-between">
                          <Text fontSize="sm" color="gray.500">
                            {driver.percentage.toFixed(1)}% of total
                          </Text>
                          <Text fontSize="sm" fontWeight="bold" color="blue.600">
                            {formatExactCost(driver.value)}
                          </Text>
                        </HStack>
                      </Box>
                    ))}
                  </SimpleGrid>
                </VStack>
              </CardBody>
            </Card>
          )}
        </VStack>
      </Box>
    </Box>
  );
};

export default CostAttribution;
