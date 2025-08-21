'use client';

import React, { useEffect, useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Badge,
  Button,
  Grid,
  GridItem,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
} from '@chakra-ui/react';
import { DollarSign, TrendingUp, TrendingDown, Calendar, AlertTriangle, Activity } from 'lucide-react';
import { Line, XAxis, YAxis, CartesianGrid, ResponsiveContainer, Area, AreaChart, LineChart } from 'recharts';

const hourlyData = [
  { time: "00:00", cost: 45, baseline: 50 },
  { time: "04:00", cost: 32, baseline: 50 },
  { time: "08:00", cost: 68, baseline: 50 },
  { time: "12:00", cost: 82, baseline: 50 },
  { time: "16:00", cost: 95, baseline: 50 },
  { time: "20:00", cost: 76, baseline: 50 }
];

const weeklyData = [
  { day: "Mon", cost: 1200, baseline: 1100, anomaly: false },
  { day: "Tue", cost: 980, baseline: 1100, anomaly: false },
  { day: "Wed", cost: 1450, baseline: 1100, anomaly: true },
  { day: "Thu", cost: 1100, baseline: 1100, anomaly: false },
  { day: "Fri", cost: 1680, baseline: 1100, anomaly: true },
  { day: "Sat", cost: 800, baseline: 1100, anomaly: false },
  { day: "Sun", cost: 750, baseline: 1100, anomaly: false }
];

const costSpikes = [
  {
    region: "us-east-1",
    increase: "+25%",
    cost: "$420",
    time: "2 hours ago",
    reason: "3 new t3.large instances launched"
  },
  {
    region: "eu-west-1",
    increase: "+18%",
    cost: "$320",
    time: "5 hours ago",
    reason: "GPU instance p3.2xlarge started"
  },
  {
    region: "us-west-2",
    increase: "+12%",
    cost: "$180",
    time: "1 day ago",
    reason: "Increased data transfer costs"
  }
];

// KPICard component
const KPICard: React.FC<{
  title: string;
  value: string;
  change: string;
  changeType: 'positive' | 'negative' | 'neutral';
  icon: React.ComponentType<{ size?: number; color?: string }>;
  variant?: 'default' | 'waste' | 'efficiency';
}> = ({ title, value, change, changeType, icon: Icon, variant = 'default' }) => {
  const getVariantStyles = () => {
    switch (variant) {
      case 'waste':
        return { borderColor: 'red.200', bg: 'red.50' };
      case 'efficiency':
        return { borderColor: 'green.200', bg: 'green.50' };
      default:
        return { borderColor: 'gray.200', bg: 'white' };
    }
  };

  const getIconStyles = () => {
    switch (variant) {
      case 'waste':
        return 'red.600';
      case 'efficiency':
        return 'green.600';
      default:
        return 'blue.600';
    }
  };

  const getChangeStyles = () => {
    switch (changeType) {
      case 'positive':
        return 'green.600';
      case 'negative':
        return 'red.600';
      default:
        return 'gray.600';
    }
  };

  const styles = getVariantStyles();

  return (
    <Box
      bg={styles.bg}
      p={6}
      borderRadius="lg"
      boxShadow="sm"
      border="1px solid"
      borderColor={styles.borderColor}
    >
      <VStack align="start" spacing={2}>
        <HStack justify="space-between" w="full">
          <Text fontSize="sm" color="gray.500" fontWeight="medium">
            {title}
          </Text>
          <Icon size={16} color={getIconStyles()} />
        </HStack>
        <Text fontSize="3xl" fontWeight="bold" color="gray.700">
          {value}
        </Text>
        <Text fontSize="sm" color={getChangeStyles()}>
          {change}
        </Text>
      </VStack>
    </Box>
  );
};

const LiveCostOverview: React.FC = () => {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) {
    return (
      <Box bg="gray.50" minH="100vh" py={6}>
        <Box maxW="7xl" mx="auto" px={6}>
          <Text>Loading...</Text>
        </Box>
      </Box>
    );
  }

  return (
    <Box bg="gray.50" minH="100vh" py={6}>
      <Box maxW="7xl" mx="auto" px={6}>
        {/* Summary KPI Cards */}
        <Grid templateColumns="repeat(auto-fit, minmax(250px, 1fr))" gap={4} mb={6}>
          <KPICard
            title="Current Month Spend"
            value="$8,247"
            change="+12% vs last month"
            changeType="neutral"
            icon={DollarSign}
          />
          <KPICard
            title="Yesterday's Spend"
            value="$278"
            change="+5% vs avg daily spend"
            changeType="negative"
            icon={Calendar}
            variant="waste"
          />
          <KPICard
            title="Daily Burn Rate"
            value="$178"
            change="-8% from previous day"
            changeType="positive"
            icon={TrendingDown}
            variant="efficiency"
          />
          <KPICard
            title="Forecasted Month Spend"
            value="$5,340"
            change="Based on current trends"
            changeType="neutral"
            icon={TrendingUp}
          />
        </Grid>

        <Grid templateColumns="repeat(auto-fit, minmax(400px, 1fr))" gap={6} mb={6}>
          {/* Trend Graph */}
          <GridItem colSpan={{ base: 1, lg: 2 }}>
            <Box bg="white" p={6} borderRadius="lg" boxShadow="sm" border="1px solid" borderColor="gray.200">
              <HStack justify="space-between" mb={4}>
                <HStack spacing={2}>
                  <Activity size={20} color="#2563eb" />
                  <Text fontSize="xl" fontWeight="semibold">Live Cost Trends</Text>
                </HStack>
              </HStack>
              
              <Tabs variant="enclosed" colorScheme="blue">
                <TabList mb={4}>
                  <Tab>Last 24 Hours</Tab>
                  <Tab>Last 7 Days</Tab>
                </TabList>

                <TabPanels>
                  <TabPanel p={0}>
                    <Box h="80">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={hourlyData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="time" />
                          <YAxis />
                          <Area 
                            type="monotone" 
                            dataKey="cost" 
                            stroke="#2563eb" 
                            fill="#93c5fd" 
                            name="Current Cost"
                          />
                          <Line 
                            type="monotone" 
                            dataKey="baseline" 
                            stroke="#64748b" 
                            strokeDasharray="5 5"
                            name="Baseline"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </Box>
                  </TabPanel>

                  <TabPanel p={0}>
                    <Box h="80">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={weeklyData}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="day" />
                          <YAxis />
                          <Area 
                            type="monotone" 
                            dataKey="cost" 
                            stroke="#2563eb" 
                            fill="#93c5fd" 
                            name="Daily Cost"
                          />
                          <Line 
                            type="monotone" 
                            dataKey="baseline" 
                            stroke="#64748b" 
                            strokeDasharray="5 5"
                            name="Baseline"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </Box>
                  </TabPanel>
                </TabPanels>
              </Tabs>
            </Box>
          </GridItem>

          {/* Cost Spike Alerts */}
          <GridItem>
            <Box bg="white" p={6} borderRadius="lg" boxShadow="sm" border="1px solid" borderColor="gray.200">
              <HStack spacing={2} mb={4}>
                <AlertTriangle size={20} color="#d97706" />
                <Text fontSize="xl" fontWeight="semibold">Cost Spike Alerts</Text>
              </HStack>
              <VStack spacing={4} align="stretch">
                {costSpikes.map((spike, index) => (
                  <Box key={index} p={3} border="1px solid" borderColor="gray.200" borderRadius="lg">
                    <HStack justify="space-between" mb={2}>
                      <VStack align="start" spacing={1}>
                        <Text fontWeight="medium">{spike.region}</Text>
                        <Text fontSize="sm" color="gray.600">{spike.time}</Text>
                      </VStack>
                      <Badge 
                        colorScheme="red" 
                        variant="subtle"
                      >
                        {spike.increase}
                      </Badge>
                    </HStack>
                    <Text fontSize="sm" mb={2}>{spike.reason}</Text>
                    <HStack justify="space-between">
                      <Text fontWeight="semibold" color="red.600">{spike.cost}</Text>
                      <Button variant="outline" size="sm">
                        Investigate
                      </Button>
                    </HStack>
                  </Box>
                ))}
              </VStack>
            </Box>
          </GridItem>
        </Grid>

        {/* Real-time Cost Summary */}
        <Grid templateColumns="repeat(auto-fit, minmax(300px, 1fr))" gap={4}>
          <Box bg="green.50" border="1px solid" borderColor="green.200" borderRadius="lg" p={4}>
            <HStack spacing={3}>
              <Box p={2} bg="green.600" borderRadius="lg">
                <TrendingDown size={16} color="white" />
              </Box>
              <VStack align="start" spacing={1}>
                <Text fontWeight="medium" color="green.900">Cost Optimization</Text>
                <Text fontSize="sm" color="green.700">Saved $420 this week through auto-scaling</Text>
              </VStack>
            </HStack>
          </Box>

          <Box bg="blue.50" border="1px solid" borderColor="blue.200" borderRadius="lg" p={4}>
            <HStack spacing={3}>
              <Box p={2} bg="blue.600" borderRadius="lg">
                <Activity size={16} color="white" />
              </Box>
              <VStack align="start" spacing={1}>
                <Text fontWeight="medium" color="blue.900">Live Monitoring</Text>
                <Text fontSize="sm" color="blue.700">32 instances actively monitored</Text>
              </VStack>
            </HStack>
          </Box>

          <Box bg="orange.50" border="1px solid" borderColor="orange.200" borderRadius="lg" p={4}>
            <HStack spacing={3}>
              <Box p={2} bg="orange.600" borderRadius="lg">
                <AlertTriangle size={16} color="white" />
              </Box>
              <VStack align="start" spacing={1}>
                <Text fontWeight="medium" color="orange.900">Active Alerts</Text>
                <Text fontSize="sm" color="orange.700">5 cost anomalies detected today</Text>
              </VStack>
            </HStack>
          </Box>
        </Grid>
      </Box>
    </Box>
  );
};

export default LiveCostOverview; 