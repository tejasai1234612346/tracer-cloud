'use client';

import React, { useState, useMemo, useCallback } from 'react';
import {
  Box,
  Card,
  CardBody,
  Heading,
  Text,
  Select,
  HStack,
  VStack,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Spinner,
  Button,
  Badge,
  useColorModeValue,
  Grid,
  ButtonGroup,
  Switch,
  FormControl,
  FormLabel,
  Input,
  InputGroup,
  InputLeftElement,
  SimpleGrid,
} from '@chakra-ui/react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip as RechartsTooltip,
  Legend,
  ResponsiveContainer,
  ReferenceArea,
  ReferenceDot,
  ReferenceLine,
} from 'recharts';
import { format } from 'date-fns';
import { 
  RefreshCw, 
  Cpu, 
  HardDrive, 
  Gpu, 
  Search,
  Download,
  Image,
  Clock,
  Info,
  Zap,
} from 'lucide-react';
import { useInstances } from '../hooks/useInstances';
import { useInstanceMetrics } from '../hooks/useInstanceMetrics';
import { analyze, rollingAvg } from '../lib/utils/metricsInsights';

// Time window options
const TIME_WINDOWS = [
  { value: '1h', label: '1h', resolution: '1 minute' },
  { value: '24h', label: '24h', resolution: '5 minutes' },
  { value: '7d', label: '7d', resolution: '1 hour' },
];

export default function UtilizationTimeline() {
  // State management
  const [selectedInstance, setSelectedInstance] = useState<string>('');
  const [timeWindow, setTimeWindow] = useState<'1h' | '24h' | '7d'>('24h');
  const [searchTerm, setSearchTerm] = useState('');
  const [showCpu, setShowCpu] = useState(true);
  const [showMem, setShowMem] = useState(true);
  const [showGpu, setShowGpu] = useState(true);
  const [showAvg, setShowAvg] = useState(false);
  const [comparePrev, setComparePrev] = useState(false);

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  // Fetch instances for the selector
  const { data: instancesResponse, isLoading: instancesLoading } = useInstances({});
  const instances = instancesResponse?.data || [];

  // Fetch metrics data
  const { data: metricsData, isLoading: metricsLoading, error, refetch } = useInstanceMetrics({
    instanceId: selectedInstance || undefined,
    window: timeWindow
  });



  // Filter instances based on search
  const filteredInstances = useMemo(() => {
    if (!searchTerm) return instances;
    return instances.filter(instance => 
      instance.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      instance.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      instance.team?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [instances, searchTerm]);

  // Generate insights from metrics data
  const insights = useMemo(() => {
    if (!metricsData?.points) return null;
    return analyze(metricsData.points);
  }, [metricsData]);

  // Calculate KPI values
  const kpiValues = useMemo(() => {
    if (!metricsData?.points || metricsData.points.length === 0) {
      return {
        cpuAvg: 0, memAvg: 0, currentCpu: 0, currentMem: 0, currentGpu: 0
      };
    }

    const points = metricsData.points;
    const cpuValues = points.map(p => p.cpu);
    const memValues = points.map(p => p.mem);
    const gpuValues = points.map(p => p.gpu).filter((g): g is number => g !== undefined);

    return {
      cpuAvg: cpuValues.reduce((sum, val) => sum + val, 0) / cpuValues.length,
      memAvg: memValues.reduce((sum, val) => sum + val, 0) / memValues.length,
      currentCpu: cpuValues[cpuValues.length - 1] || 0,
      currentMem: memValues[memValues.length - 1] || 0,
      currentGpu: gpuValues.length > 0 ? gpuValues[gpuValues.length - 1] : 0
    };
  }, [metricsData]);

  // Export functions
  const exportCSV = useCallback(() => {
    if (!metricsData?.points) return;

    const headers = ['Timestamp'];
    if (showCpu) headers.push('CPU (%)');
    if (showMem) headers.push('Memory (%)');
    if (showGpu && metricsData.hasGpu) headers.push('GPU (%)');

    const csvContent = [
      headers.join(','),
      ...metricsData.points.map(point => {
        const row = [format(new Date(point.ts), 'yyyy-MM-dd HH:mm:ss')];
        if (showCpu) row.push(point.cpu.toFixed(2));
        if (showMem) row.push(point.mem.toFixed(2));
        if (showGpu && metricsData.hasGpu) row.push((point.gpu || 0).toFixed(2));
        return row.join(',');
      })
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `utilization-${selectedInstance || 'all'}-${timeWindow}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  }, [metricsData, showCpu, showMem, showGpu, selectedInstance, timeWindow]);

  const exportPNG = useCallback(() => {
    const chartContainer = document.getElementById('timeline-chart');
    if (!chartContainer) return;

    // Simple approach - in production you might want to use html-to-image
    alert('PNG export functionality requires html-to-image library. CSV export is available.');
  }, []);

  // Chart data transformation
  const chartData = useMemo(() => {
    if (!metricsData?.points) return [];

    const points = metricsData.points;
    const cpuValues = points.map(p => p.cpu);
    const memValues = points.map(p => p.mem);
    const gpuValues = points.map(p => p.gpu || 0);

    // Calculate rolling averages if needed
    const cpuAvg = showAvg ? rollingAvg(cpuValues, 7) : [];
    const memAvg = showAvg ? rollingAvg(memValues, 7) : [];
    const gpuAvg = showAvg ? rollingAvg(gpuValues, 7) : [];

    return points.map((point, index) => ({
      ts: point.ts,
      timestamp: format(new Date(point.ts), timeWindow === '1h' ? 'HH:mm' : 'MMM d, HH:mm'),
      cpu: showCpu ? point.cpu : undefined,
      mem: showMem ? point.mem : undefined,
      gpu: showGpu && point.gpu !== undefined ? point.gpu : undefined,
      cpuAvg: showAvg && cpuAvg[index] !== undefined ? cpuAvg[index] : undefined,
      memAvg: showAvg && memAvg[index] !== undefined ? memAvg[index] : undefined,
      gpuAvg: showAvg && gpuAvg[index] !== undefined ? gpuAvg[index] : undefined,
    }));
  }, [metricsData, showCpu, showMem, showGpu, showAvg, timeWindow]);

  // Spike annotations
  const spikeAnnotations = useMemo(() => {
    if (!insights?.peakEvents || !metricsData?.points) return [];
    
    return insights.peakEvents.map(event => {
      const pointIndex = metricsData.points.findIndex(p => p.ts === event.ts);
      if (pointIndex === -1) return null;
      
      return {
        x: pointIndex,
        y: event.value,
        fill: event.metric === 'cpu' ? '#3182ce' : '#d69e2e',
        stroke: event.metric === 'cpu' ? '#1e40af' : '#a16207',
        strokeWidth: 2,
        r: 4,
      };
    }).filter(Boolean);
  }, [insights, metricsData]);

  // Loading state
  if (instancesLoading || metricsLoading) {
    return (
      <Box bg="gray.50" minH="100vh" py={6}>
        <Box maxW="7xl" mx="auto" px={6}>
          <Card bg={bgColor} border="1px solid" borderColor={borderColor} shadow="sm">
            <CardBody py={12}>
              <VStack spacing={6} align="center">
                <Spinner size="xl" color="#280883" thickness="4px" />
                <VStack spacing={2} align="center">
                  <Text fontSize="lg" fontWeight="semibold" color="gray.800">
                    Loading Utilization Data
                  </Text>
                  <Text fontSize="sm" color="gray.600">
                    Fetching AWS CloudWatch metrics...
                  </Text>
                </VStack>
              </VStack>
            </CardBody>
          </Card>
        </Box>
      </Box>
    );
  }

  // Error state
  if (error) {
    return (
      <Box bg="gray.50" minH="100vh" py={6}>
        <Box maxW="7xl" mx="auto" px={6}>
          <Card bg={bgColor} border="1px solid" borderColor={borderColor} shadow="sm">
            <CardBody py={8}>
              <Alert status="error" borderRadius="lg">
                <AlertIcon />
                <Box>
                  <AlertTitle>Failed to load utilization data!</AlertTitle>
                  <AlertDescription>
                    {error instanceof Error ? error.message : 'Failed to fetch utilization data from AWS'}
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

  // No data state
  if (!metricsData || !metricsData.points || metricsData.points.length === 0) {
    return (
      <Box bg="gray.50" minH="100vh" py={6}>
        <Box maxW="7xl" mx="auto" px={6}>
          <Card bg={bgColor} border="1px solid" borderColor={borderColor} shadow="sm">
            <CardBody py={8}>
              <Alert status="info" borderRadius="lg">
                <AlertIcon />
                <Text>No utilization data available for the selected period</Text>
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
          <Card bg={bgColor} border="1px solid" borderColor={borderColor} shadow="sm">
            <CardBody py={6}>
              <VStack spacing={6} align="stretch">
                <HStack justify="space-between" width="100%">
                  <Box>
                    <Heading size="lg" color="gray.800" mb={2}>
                      Resource Utilization Timeline
                    </Heading>
                    <Text color="gray.600">
                      Monitor CPU, Memory, and GPU usage across your instances with real-time metrics
                    </Text>
                    <Text fontSize="sm" color="gray.500" mt={1}>
                      Data resolution: {TIME_WINDOWS.find(w => w.value === timeWindow)?.resolution}
                </Text>
                  </Box>
                  
                  <HStack spacing={4}>
                    {/* Instance Selector */}
                    <Box minW="300px">
                      <InputGroup>
                        <InputLeftElement pointerEvents="none">
                          <Search size={16} color="gray.400" />
                        </InputLeftElement>
                        <Input
                          placeholder="Search instances..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          size="sm"
                          mb={2}
                        />
                      </InputGroup>
                      <Select
                        value={selectedInstance}
                        onChange={(e) => setSelectedInstance(e.target.value)}
                        size="sm"
                      >
                        <option value="">All instances (aggregate)</option>
                        {filteredInstances.map(instance => (
                          <option key={instance.id} value={instance.id}>
                            {instance.name} ({instance.id}) — {instance.team || 'Unknown'} · {instance.region}
                          </option>
                        ))}
                      </Select>
        </Box>

                    {/* Time Window Selector */}
                    <ButtonGroup isAttached size="sm">
                      {TIME_WINDOWS.map(window => (
                        <Button
                          key={window.value}
                          variant={timeWindow === window.value ? 'solid' : 'outline'}
                          colorScheme={timeWindow === window.value ? 'blue' : 'gray'}
                          onClick={() => setTimeWindow(window.value as '1h' | '24h' | '7d')}
                        >
                          {window.label}
                        </Button>
                      ))}
                    </ButtonGroup>

                    <Button
                      leftIcon={<RefreshCw size={16} />}
                      onClick={() => refetch()}
                      bg="#280883"
                      color="white"
                      _hover={{ bg: "#200666" }}
                      size="sm"
                    >
                      Refresh
                    </Button>
                  </HStack>
                  </HStack>

                {/* Chart Controls */}
                <HStack spacing={6} wrap="wrap">
                  <HStack spacing={4}>
                    <Button
                      size="sm"
                      variant={showCpu ? 'solid' : 'outline'}
                      colorScheme={showCpu ? 'blue' : 'gray'}
                      leftIcon={<Cpu size={16} />}
                      onClick={() => setShowCpu(!showCpu)}
                    >
                      CPU
                    </Button>
                    <Button
                      size="sm"
                      variant={showMem ? 'solid' : 'outline'}
                      colorScheme={showMem ? 'green' : 'gray'}
                      leftIcon={<HardDrive size={16} />}
                      onClick={() => setShowMem(!showMem)}
                    >
                      Memory
                    </Button>
                    <Button
                      size="sm"
                      variant={showGpu ? 'solid' : 'outline'}
                      colorScheme={showGpu ? 'yellow' : 'gray'}
                      leftIcon={<Gpu size={16} />}
                      onClick={() => setShowGpu(!showGpu)}
                      isDisabled={!metricsData.hasGpu}
                    >
                      GPU {!metricsData.hasGpu && '(N/A)'}
                    </Button>
                  </HStack>

                  <HStack spacing={4}>
                    <FormControl display="flex" alignItems="center" w="auto">
                      <FormLabel htmlFor="rolling-avg" mb="0" fontSize="sm">
                        Rolling Avg
                      </FormLabel>
                      <Switch
                        id="rolling-avg"
                        isChecked={showAvg}
                        onChange={(e) => setShowAvg(e.target.checked)}
                        colorScheme="blue"
                        size="sm"
                      />
                    </FormControl>

                    <FormControl display="flex" alignItems="center" w="auto">
                      <FormLabel htmlFor="compare-prev" mb="0" fontSize="sm">
                        Compare Prev
                      </FormLabel>
                      <Switch
                        id="compare-prev"
                        isChecked={comparePrev}
                        onChange={(e) => setComparePrev(e.target.checked)}
                        colorScheme="purple"
                        size="sm"
                      />
                    </FormControl>
                  </HStack>

                  <HStack spacing={2}>
                    <Button
                      leftIcon={<Download size={16} />}
                      onClick={exportCSV}
                      size="sm"
                      variant="outline"
                      colorScheme="green"
                    >
                      CSV
                    </Button>
                    <Button
                      leftIcon={<Image size={16} />}
                      onClick={exportPNG}
                      size="sm"
                      variant="outline"
                      colorScheme="blue"
                    >
                      PNG
                    </Button>
                  </HStack>
                </HStack>
              </VStack>
            </CardBody>
          </Card>

          {/* KPI Cards */}
          <Grid templateColumns={{ base: '1fr', md: 'repeat(2, 1fr)', lg: 'repeat(5, 1fr)' }} gap={6}>
            <Card>
              <CardBody>
                <Stat>
                  <StatLabel color="blue.600">
                    <HStack spacing={2}>
                      <Cpu size={16} />
                      <Text>CPU Average</Text>
                    </HStack>
                  </StatLabel>
                  <StatNumber fontSize="2xl" color="blue.600">
                    {kpiValues.cpuAvg.toFixed(1)}%
                  </StatNumber>
                  <StatHelpText>
                    Current: {kpiValues.currentCpu.toFixed(1)}%
                  </StatHelpText>
                </Stat>
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <Stat>
                  <StatLabel color="green.600">
                    <HStack spacing={2}>
                      <HardDrive size={16} />
                      <Text>Memory Average</Text>
                    </HStack>
                  </StatLabel>
                  <StatNumber fontSize="2xl" color="green.600">
                    {kpiValues.memAvg.toFixed(1)}%
                  </StatNumber>
                  <StatHelpText>
                    Current: {kpiValues.currentMem.toFixed(1)}%
                  </StatHelpText>
                </Stat>
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <Stat>
                  <StatLabel color="purple.600">
                    <Text>Current CPU</Text>
                  </StatLabel>
                  <StatNumber fontSize="2xl" color="purple.600">
                    {kpiValues.currentCpu.toFixed(1)}%
                  </StatNumber>
                  <StatHelpText>
                    Latest measurement
                  </StatHelpText>
                </Stat>
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <Stat>
                  <StatLabel color="orange.600">
                    <Text>Current Memory</Text>
                  </StatLabel>
                  <StatNumber fontSize="2xl" color="orange.600">
                    {kpiValues.currentMem.toFixed(1)}%
                  </StatNumber>
                  <StatHelpText>
                    Latest measurement
                  </StatHelpText>
                </Stat>
              </CardBody>
            </Card>

            <Card>
              <CardBody>
                <Stat>
                  <StatLabel color="yellow.600">
                    <HStack spacing={2}>
                      <Gpu size={16} />
                      <Text>Current GPU</Text>
                    </HStack>
                  </StatLabel>
                  <StatNumber fontSize="2xl" color="yellow.600">
                    {metricsData.hasGpu ? `${kpiValues.currentGpu.toFixed(1)}%` : 'N/A'}
                  </StatNumber>
                  <StatHelpText>
                    {metricsData.hasGpu ? 'Latest measurement' : 'GPU not available'}
                  </StatHelpText>
                </Stat>
              </CardBody>
            </Card>
          </Grid>

          {/* Chart */}
          <Card>
            <CardBody>
              <Box id="timeline-chart" height="500px" position="relative">
                  <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 0, 0, 0.1)" />
                    
                    {/* Reference areas for idle and high usage */}
                    <ReferenceArea y1={0} y2={10} fill="rgba(59, 130, 246, 0.1)" stroke="rgba(59, 130, 246, 0.3)" />
                    <ReferenceArea y1={80} y2={100} fill="rgba(239, 68, 68, 0.1)" stroke="rgba(239, 68, 68, 0.3)" />
                    
                    {/* Reference line at 50% */}
                    <ReferenceLine y={50} stroke="rgba(0, 0, 0, 0.2)" strokeDasharray="3 3" />
                    
                    <XAxis
                      dataKey="timestamp"
                      tick={{ fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                      interval="preserveStartEnd"
                    />
                    
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 12 }}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(value) => `${value}%`}
                    />
                    
                    <RechartsTooltip 
                      formatter={(value, name) => [value, name]}
                      labelFormatter={(label) => `Time: ${label}`}
                    />
                    <Legend />
                    
                    {/* CPU line */}
                    {showCpu && (
                      <Line
                        type="monotone"
                        dataKey="cpu"
                        stroke="#3182ce"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 6, stroke: '#1e40af', strokeWidth: 2 }}
                        name="CPU"
                      />
                    )}
                    
                    {/* CPU rolling average */}
                    {showCpu && showAvg && (
                      <Line
                        type="monotone"
                        dataKey="cpuAvg"
                        stroke="#3182ce"
                        strokeWidth={1}
                        strokeDasharray="5 5"
                        dot={false}
                        name="CPU (7pt avg)"
                      />
                    )}
                    
                    {/* Memory line */}
                    {showMem && (
                      <Line
                        type="monotone"
                        dataKey="mem"
                        stroke="#38a169"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 6, stroke: '#166534', strokeWidth: 2 }}
                        name="Memory"
                      />
                    )}
                    
                    {/* Memory rolling average */}
                    {showMem && showAvg && (
                      <Line
                        type="monotone" 
                        dataKey="memAvg"
                        stroke="#38a169"
                        strokeWidth={1}
                        strokeDasharray="5 5"
                        dot={false}
                        name="Memory (7pt avg)"
                      />
                    )}
                    
                    {/* GPU line */}
                    {showGpu && metricsData.hasGpu && (
                      <Line
                        type="monotone" 
                        dataKey="gpu"
                        stroke="#d69e2e"
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 6, stroke: '#a16207', strokeWidth: 2 }}
                        name="GPU"
                      />
                    )}
                    
                    {/* GPU rolling average */}
                    {showGpu && showAvg && metricsData.hasGpu && (
                      <Line
                        type="monotone" 
                        dataKey="gpuAvg"
                        stroke="#d69e2e"
                        strokeWidth={1}
                        strokeDasharray="5 5"
                        dot={false}
                        name="GPU (7pt avg)"
                      />
                    )}
                    
                    {/* Spike annotations */}
                    {spikeAnnotations.map((annotation, index) => (
                      annotation && (
                      <ReferenceDot
                        key={index}
                        x={annotation.x}
                        y={annotation.y}
                        r={annotation.r}
                        fill={annotation.fill}
                        stroke={annotation.stroke}
                        strokeWidth={annotation.strokeWidth}
                      />
                      )
                    ))}
                  </LineChart>
                  </ResponsiveContainer>
                </Box>
            </CardBody>
          </Card>

          {/* Insights Panel */}
          {insights && (
            <Card bg={bgColor} border="1px solid" borderColor={borderColor} shadow="sm">
              <CardBody py={6}>
                <VStack spacing={4} align="stretch">
                  <Heading size="md" color="gray.800">Performance Insights</Heading>
                  <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6}>
                    {/* Idle Time */}
                    <Box p={4} bg="blue.50" borderRadius="md" border="1px solid" borderColor="blue.200">
                      <HStack spacing={3} mb={2}>
                        <Clock size={20} color="#3182ce" />
                        <Text fontSize="sm" fontWeight="semibold" color="blue.700">
                          Idle Time
                        </Text>
                      </HStack>
                      <Text fontSize="lg" fontWeight="bold" color="blue.800" mb={1}>
                        {insights.idleHours.toFixed(1)}h
                      </Text>
                      <Text fontSize="sm" color="blue.600" mb={2}>
                        CPU &lt; 10% in last {timeWindow}
                      </Text>
                      <Badge colorScheme="blue" variant="subtle">
                        {insights.idleHours > 0 ? 'LOW' : 'HIGH'} impact
                      </Badge>
                    </Box>

                    {/* Off-Hours Idle */}
                    <Box p={4} bg="purple.50" borderRadius="md" border="1px solid" borderColor="purple.200">
                      <HStack spacing={3} mb={2}>
                        <Zap size={20} color="#805ad5" />
                        <Text fontSize="sm" fontWeight="semibold" color="purple.700">
                          Off-Hours Idle
                        </Text>
                      </HStack>
                      <Text fontSize="lg" fontWeight="bold" color="purple.800" mb={1}>
                        {insights.offHoursIdleHours.toFixed(1)}h
                      </Text>
                      <Text fontSize="sm" color="purple.600" mb={2}>
                        Nights/weekends idle time
                      </Text>
                      <Badge colorScheme="purple" variant="subtle">
                        {insights.offHoursIdleHours > 0 ? 'MEDIUM' : 'LOW'} impact
                      </Badge>
        </Box>

                    {/* Memory Headroom */}
                    <Box p={4} bg="green.50" borderRadius="md" border="1px solid" borderColor="green.200">
                      <HStack spacing={3} mb={2}>
                        <HardDrive size={20} color="#38a169" />
                        <Text fontSize="sm" fontWeight="semibold" color="green.700">
                          Memory Headroom
                        </Text>
            </HStack>
                      <Text fontSize="lg" fontWeight="bold" color="green.800" mb={1}>
                        {insights.memCeil.toFixed(1)}%
                      </Text>
                      <Text fontSize="sm" color="green.600" mb={2}>
                        Peak memory usage
                      </Text>
                      <Badge colorScheme="green" variant="subtle">
                        {insights.memCeil < 50 ? 'HIGH' : 'MEDIUM'} impact
                      </Badge>
                    </Box>
                  </SimpleGrid>

                  {/* Suggestions */}
                  {insights.suggestions.length > 0 && (
                    <Box>
                      <Text fontSize="md" fontWeight="semibold" color="gray.700" mb={3}>
                        Recommendations
                      </Text>
                      <VStack spacing={2} align="stretch">
                        {insights.suggestions.map((suggestion, index) => (
                          <HStack key={index} p={3} bg="gray.50" borderRadius="md">
                            <Info size={16} color="#3182ce" />
                            <Text fontSize="sm" color="gray.700">
                              {suggestion}
                            </Text>
                </HStack>
              ))}
                      </VStack>
                    </Box>
                  )}
                </VStack>
              </CardBody>
            </Card>
          )}

          {/* Data Source Info */}
          <Card bg={bgColor} border="1px solid" borderColor={borderColor} shadow="sm">
            <CardBody py={4}>
              <HStack justify="space-between" align="center">
                <HStack spacing={3}>
                  <Badge colorScheme="blue" variant="subtle">
                    Real-time Data
                  </Badge>
                  <Text fontSize="sm" color="gray.600">
                    Metrics from AWS CloudWatch
                  </Text>
                </HStack>
                <Text fontSize="xs" color="gray.500">
                  Last updated: {metricsData.points.length > 0 ? format(new Date(metricsData.points[metricsData.points.length - 1].ts), 'MMM d, HH:mm:ss') : 'N/A'}
                </Text>
            </HStack>
            </CardBody>
          </Card>
            </VStack>
      </Box>
    </Box>
  );
} 