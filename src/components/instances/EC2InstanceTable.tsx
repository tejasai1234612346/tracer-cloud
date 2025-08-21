'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Box,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  Badge,
  Button,
  HStack,
  VStack,
  Text,
  Select,
  Flex,
  Spinner,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Card,
  CardBody,
  Heading,
  IconButton,
  Tooltip,
  useColorModeValue,
  Grid,
  Icon,
} from '@chakra-ui/react';
import { 
  RefreshCw, 
  AlertTriangle, 
  ArrowUpDown, 
  ChevronDown,
  ChevronRight,
  Lightbulb,
  Zap,
  Clock,
  Trash2,
  Move,
  Shield,
  Eye,
  Settings,
  AlertCircle,
  Info,
} from 'lucide-react';
import { useInstances } from '../../hooks/useInstances';
import { EC2Instance } from '../../types';

const EC2InstanceTable: React.FC = () => {
  const [sortField, setSortField] = useState<'name' | 'state' | 'costPerHour' | 'wasteScore' | 'priority'>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [selectedRegion, setSelectedRegion] = useState<string>('all');
  const [selectedType, setSelectedType] = useState<string>('all');
  const [selectedTeam, setSelectedTeam] = useState<string>('all');
  const [selectedState, setSelectedState] = useState<string>('all');
  const [isHydrated, setIsHydrated] = useState(false);
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  const headerBgColor = useColorModeValue('gray.50', 'gray.700');
  const rowHoverBgColor = useColorModeValue('gray.50', 'gray.700');

  useEffect(() => {
    setIsHydrated(true);
  }, []);

  // SINGLE API CALL - fetches filtered instances
  const { 
    data: response, 
    isLoading, 
    error, 
    refetch 
  } = useInstances({
    region: selectedRegion !== 'all' ? selectedRegion : undefined,
    instanceType: selectedType !== 'all' ? selectedType : undefined,
    team: selectedTeam !== 'all' ? selectedTeam : undefined,
    state: selectedState !== 'all' ? selectedState : undefined,
  });

  // Get filtered instances for display
  const instances: EC2Instance[] = response?.data || [];

  // OPTIMIZED: Calculate filter options only when instances change
  const filterOptions = useMemo(() => {
    const regions = [...new Set(instances.map(i => i.region))];
    const instanceTypes = [...new Set(instances.map(i => i.instanceType))];
    const teams = [...new Set(instances.map(i => i.team).filter(Boolean))];
    const states = [...new Set(instances.map(i => i.state))];
    
    return { regions, instanceTypes, teams, states };
  }, [response?.data]);

  // Destructure for easier access
  const { regions, instanceTypes, teams, states } = filterOptions;

  const toggleRowExpansion = (instanceId: string) => {
    const newExpandedRows = new Set(expandedRows);
    if (newExpandedRows.has(instanceId)) {
      newExpandedRows.delete(instanceId);
    } else {
      newExpandedRows.add(instanceId);
    }
    setExpandedRows(newExpandedRows);
  };

  const handleSort = (field: 'name' | 'state' | 'costPerHour' | 'wasteScore' | 'priority') => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const formatUptime = (hours: number): string => {
    if (hours < 24) {
      return `${hours}h`;
    } else {
      const days = Math.floor(hours / 24);
      const remainingHours = hours % 24;
      return `${days}d ${remainingHours}h`;
    }
  };

  const generateAIInsights = (instance: EC2Instance) => {
    const insights = [];
    const recommendations = [];
    const actions = [];

    const cpuUtil = (instance.cpuUtilization || 0) * 100;
    const memoryUtil = (instance.memoryUtilization || 0) * 100;
    const monthlyCost = instance.costPerHour * 24 * 30;
    const wasteScore = instance.wasteScore || 0;
    const uptimeHours = instance.uptime || 0;
    const isRunning = instance.state === 'running';
    const instanceType = instance.instanceType.toLowerCase();
    const team = instance.team || 'Unknown';

    // Generate plain-language insights
    const plainInsights: string[] = [];
    
    // Check CPU utilization (only if we have data)
    if (instance.cpuUtilization !== undefined && instance.cpuUtilization !== null) {
      if (instance.cpuUtilization < 0.1) {
        plainInsights.push("CPU usage is extremely low — consider stopping or downsizing.");
      } else if (instance.cpuUtilization < 0.2) {
        plainInsights.push("CPU usage is consistently low — consider downsizing.");
      } else if (instance.cpuUtilization < 0.3) {
        plainInsights.push("CPU usage is below optimal — monitor for optimization opportunities.");
      }
    }
    
    // Check memory utilization (only if we have data)
    if (instance.memoryUtilization !== undefined && instance.memoryUtilization !== null && instance.memoryUtilization > 0) {
      if (instance.memoryUtilization < 0.2) {
        plainInsights.push("Memory usage is very low — consider memory-optimized instance types.");
      } else if (instance.memoryUtilization < 0.4) {
        plainInsights.push("Memory usage is underutilized.");
      }
    }
    
    // Check waste score - will be updated with actual potential savings after recommendations are calculated
    if (wasteScore >= 80) {
      plainInsights.push(`Critical waste detected — optimization recommended`);
    } else if (wasteScore >= 60) {
      plainInsights.push(`High waste score — optimization recommended`);
    } else if (wasteScore >= 40) {
      plainInsights.push(`Moderate optimization opportunity`);
    }
    
    // If no specific issues found, show appropriate message
    if (plainInsights.length === 0) {
      // Only show positive message if we have actual utilization data and waste score is low
      if (instance.cpuUtilization !== undefined && instance.cpuUtilization !== null && instance.cpuUtilization > 0 && wasteScore < 40) {
        plainInsights.push("This instance appears well-utilized 👍");
      } else if (instance.cpuUtilization !== undefined && instance.cpuUtilization !== null && instance.cpuUtilization > 0) {
        plainInsights.push("Instance is running but may have optimization opportunities");
      } else {
        plainInsights.push("Limited utilization data available — monitor performance");
      }
    }

    // Utilization Analysis
    if (wasteScore >= 80) {
      insights.push({
        type: 'critical',
        title: 'Critical: Severely Underutilized',
        description: `CPU utilization is extremely low at ${cpuUtil.toFixed(1)}%. This instance is consuming resources without meaningful work.`,
        priority: 'critical',
        impact: 'High cost waste'
      });

      if (monthlyCost > 100) {
        recommendations.push({
          title: 'Immediate Termination Recommended',
          description: `High-cost instance ($${monthlyCost.toFixed(2)}/month) with minimal usage. Consider terminating if not needed for critical operations.`,
          savings: monthlyCost * 0.9,
          action: 'terminate',
          urgency: 'immediate',
          confidence: 'high'
        });
      } else if (instanceType.includes('large') || instanceType.includes('xlarge')) {
        recommendations.push({
          title: 'Downsize to Smaller Instance',
          description: `Move from ${instance.instanceType} to t3.small or t3.medium for significant cost reduction.`,
          savings: monthlyCost * 0.6,
          action: 'resize',
          urgency: 'high',
          confidence: 'high'
        });
      } else {
        recommendations.push({
          title: 'Schedule Auto-Stop',
          description: 'Stop instance during off-hours (nights/weekends) to reduce costs by ~70%.',
          savings: monthlyCost * 0.7,
          action: 'schedule',
          urgency: 'high',
          confidence: 'medium'
        });
      }
    } else if (wasteScore >= 60) {
      insights.push({
        type: 'warning',
        title: 'Warning: Underutilized',
        description: `CPU utilization is low at ${cpuUtil.toFixed(1)}%. This instance could be optimized for better cost efficiency.`,
        priority: 'high',
        impact: 'Medium cost waste'
      });

      // For high waste score, always provide recommendations regardless of cost
      if (monthlyCost > 50) {
        recommendations.push({
          title: 'Optimize Instance Size',
          description: `Consider downsizing from ${instance.instanceType} to reduce costs while maintaining performance.`,
          savings: monthlyCost * 0.4,
          action: 'resize',
          urgency: 'medium',
          confidence: 'high'
        });
      } else {
        recommendations.push({
          title: 'Implement Smart Scheduling',
          description: 'Stop instance during low-usage periods (nights/weekends) to reduce costs.',
          savings: monthlyCost * 0.5,
          action: 'schedule',
          urgency: 'medium',
          confidence: 'medium'
        });
      }
    } else {
      // Only show "Good Utilization" if we have actual CPU data and it's reasonable
      if (instance.cpuUtilization !== undefined && instance.cpuUtilization !== null && instance.cpuUtilization > 0) {
        insights.push({
          type: 'info',
          title: 'Good Utilization',
          description: `CPU utilization is good at ${cpuUtil.toFixed(1)}%. This instance is well-optimized for its current workload.`,
          priority: 'low',
          impact: 'Efficient operation'
        });
      } else {
        insights.push({
          type: 'warning',
          title: 'Limited Utilization Data',
          description: `CPU utilization data is not available or shows 0%. Monitor the instance to ensure it's actively being used.`,
          priority: 'medium',
          impact: 'Data availability'
        });
      }

      if (monthlyCost > 100) {
        recommendations.push({
          title: 'Consider Reserved Instances',
          description: `High-cost, well-utilized instance. Reserved instances could save 40-60% on long-term costs.`,
          savings: monthlyCost * 0.4,
          action: 'reserved',
          urgency: 'low',
          confidence: 'high'
        });
      }
    }

    // Cost Optimization Analysis
    if (monthlyCost > 200) {
      insights.push({
        type: 'warning',
        title: 'High-Cost Instance',
        description: `Monthly cost of $${monthlyCost.toFixed(2)} is significantly above average. Review if this level of resources is necessary.`,
        priority: 'high',
        impact: 'High cost impact'
      });

      if (cpuUtil < 30) {
        recommendations.push({
          title: 'Right-size Instance',
          description: `High cost with low utilization suggests over-provisioning. Consider downsizing to reduce costs by 40-60%.`,
          savings: monthlyCost * 0.5,
          action: 'resize',
          urgency: 'high',
          confidence: 'high'
        });
      }
    } else if (monthlyCost > 30 && monthlyCost <= 200) {
      insights.push({
        type: 'info',
        title: 'Moderate-Cost Instance',
        description: `Monthly cost of $${monthlyCost.toFixed(2)}. Consider optimization opportunities for additional savings.`,
        priority: 'medium',
        impact: 'Cost optimization'
      });

      if (uptimeHours > 720) {
        recommendations.push({
          title: 'Reserved Instance Savings',
          description: 'Long-running instance qualifies for reserved instance pricing (up to 60% savings).',
          savings: monthlyCost * 0.4,
          action: 'reserved',
          urgency: 'medium',
          confidence: 'high'
        });
      }
    }

    // Instance Type Specific Recommendations
    if (monthlyCost > 30 && cpuUtil < 50 && !instanceType.includes('spot')) {
      recommendations.push({
        title: 'Consider Spot Instances',
        description: 'This workload could benefit from spot instances for up to 90% cost savings with minimal risk.',
        savings: monthlyCost * 0.7,
        action: 'spot',
        urgency: 'low',
        confidence: 'medium'
      });
    }

    // Reserved instance recommendation is already handled in the cost optimization section above

    // Operational Insights
    if (uptimeHours > 1680) {
      insights.push({
        type: 'info',
        title: 'Long-Running Instance',
        description: `Instance has been running for ${Math.floor(uptimeHours / 24)} days. Consider if continuous operation is necessary.`,
        priority: 'medium',
        impact: 'Operational efficiency'
      });
    }

    if (uptimeHours > 48 && uptimeHours < 1680) {
      insights.push({
        type: 'info',
        title: 'Stable Operation',
        description: `Instance has been running for ${Math.floor(uptimeHours / 24)} days. Consider reserved instance pricing for cost savings.`,
        priority: 'low',
        impact: 'Cost optimization'
      });
    }

    if (memoryUtil > 0 && memoryUtil < 20) {
      insights.push({
        type: 'info',
        title: 'Low Memory Utilization',
        description: `Memory usage is only ${memoryUtil.toFixed(1)}%. Consider memory-optimized instance types for better cost efficiency.`,
        priority: 'medium',
        impact: 'Resource optimization'
      });
    }

    // Team-Specific Recommendations
    if (team.toLowerCase().includes('dev') || team.toLowerCase().includes('test')) {
      if (isRunning && uptimeHours > 168) {
        insights.push({
          type: 'info',
          title: 'Development Environment',
          description: 'Development/test instance running continuously. Consider auto-stop policies.',
          priority: 'medium',
          impact: 'Development efficiency'
        });
      }
    }

    // Only add bioinformatics insight if it's actually relevant (low utilization + bio team)
    if ((team.toLowerCase().includes('bio') || team.toLowerCase().includes('genomics')) && 
        cpuUtil < 50 && wasteScore > 30) {
      insights.push({
        type: 'info',
        title: 'Bioinformatics Workload Pattern',
        description: 'Variable resource usage detected. Consider auto-scaling or spot instances for cost optimization during low-usage periods.',
        priority: 'medium',
        impact: 'Workload optimization'
      });
    }

    // Fallback recommendation for moderate waste scores that didn't get recommendations above
    if (wasteScore >= 40 && recommendations.length === 0) {
      recommendations.push({
        title: 'Monitor and Optimize',
        description: `Waste score of ${wasteScore} indicates potential for optimization. Consider reviewing usage patterns.`,
        savings: monthlyCost * 0.2, // Conservative 20% savings estimate
        action: 'monitor',
        urgency: 'low',
        confidence: 'medium'
      });
    }

    // Action Generation
    if (recommendations.length > 0) {
      const criticalActions = recommendations.filter(r => r.urgency === 'immediate' || r.urgency === 'high');
      const lowActions = recommendations.filter(r => r.urgency === 'low');

      if (criticalActions.length > 0) {
        const primaryAction = criticalActions.reduce((max, curr) => 
          curr.savings > max.savings ? curr : max
        );
        
        actions.push({
          label: primaryAction.action === 'terminate' ? 'Terminate Instance' :
                 primaryAction.action === 'resize' ? 'Resize Instance' :
                 primaryAction.action === 'schedule' ? 'Schedule Auto-Stop' : 'Apply Optimization',
          variant: 'solid',
          colorScheme: 'red',
          action: primaryAction.action,
          savings: primaryAction.savings
        });
      }

      // Removed "Optimize Configuration" button as it had no functionality

      if (lowActions.length > 0) {
        actions.push({
          label: 'Review Options',
          variant: 'ghost',
          colorScheme: 'gray',
          action: 'review'
        });
      }
    }

    const totalSavings = recommendations.reduce((sum, rec) => sum + rec.savings, 0);
    
    // Update plain insights with actual potential savings
    const updatedPlainInsights = plainInsights.map(insight => {
      if (insight.includes('Critical waste detected')) {
        return `Critical waste detected — potential monthly savings: $${totalSavings.toFixed(2)}`;
      } else if (insight.includes('High waste score')) {
        return `High waste score — potential monthly savings: $${totalSavings.toFixed(2)}`;
      } else if (insight.includes('Moderate optimization opportunity')) {
        return `Moderate optimization opportunity — potential monthly savings: $${totalSavings.toFixed(2)}`;
      }
      return insight;
    });

    const confidenceScore = Math.min(100, 
      (recommendations.length * 20) + 
      (insights.length * 10) + 
      (cpuUtil > 0 ? 30 : 0) + 
      (monthlyCost > 0 ? 20 : 0)
    );

    return {
      insights,
      recommendations,
      actions,
      plainInsights: updatedPlainInsights,
      totalSavings,
      confidenceScore,
      priority: recommendations.length > 0 ? 
        (recommendations.some(r => r.urgency === 'immediate') ? 'critical' :
         recommendations.some(r => r.urgency === 'high') ? 'high' : 'medium') : 'low'
    };
  };

  if (!isHydrated) {
    return (
      <Box bg="gray.50" minH="100vh" py={6}>
        <Box maxW="7xl" mx="auto" px={6}>
          <Card bg="white" border="1px solid" borderColor="gray.200" shadow="sm">
            <CardBody py={12}>
              <Flex justify="center" align="center" minH="200px">
                <Spinner size="lg" color="#280883" />
              </Flex>
            </CardBody>
          </Card>
        </Box>
      </Box>
    );
  }

  if (isLoading) {
    return (
      <Box bg="gray.50" minH="100vh" py={6}>
        <Box maxW="7xl" mx="auto" px={6}>
          <Card bg="white" border="1px solid" borderColor="gray.200" shadow="sm">
            <CardBody py={12}>
              <VStack spacing={6} align="center">
                <Spinner size="xl" color="#280883" thickness="4px" />
                <VStack spacing={2} align="center">
                  <Text fontSize="lg" fontWeight="semibold" color="gray.800">
                    Loading AWS Instances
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
      <Box bg="gray.50" minH="100vh" py={6}>
        <Box maxW="7xl" mx="auto" px={6}>
          <Card bg="white" border="1px solid" borderColor="gray.200" shadow="sm">
            <CardBody py={8}>
              <Alert status="error" borderRadius="lg">
                <AlertIcon />
                <Box>
                  <AlertTitle>Failed to load instances!</AlertTitle>
                  <AlertDescription>{error instanceof Error ? error.message : 'Failed to load instances'}</AlertDescription>
                </Box>
              </Alert>
            </CardBody>
          </Card>
        </Box>
      </Box>
    );
  }

  const filteredInstances = instances.filter(instance => {
    if (selectedRegion !== 'all' && instance.region !== selectedRegion) return false;
    if (selectedType !== 'all' && !instance.instanceType.startsWith(selectedType)) return false;
    if (selectedTeam !== 'all' && instance.team !== selectedTeam) return false;
    if (selectedState !== 'all' && instance.state !== selectedState) return false;
    return true;
  });

  const sortedInstances = [...filteredInstances].sort((a, b) => {
    let aValue: string | number;
    let bValue: string | number;
    
    if (sortField === 'priority') {
      // For priority sorting, convert waste score to priority level for proper text sorting
      const getPriorityLevel = (wasteScore: number): string => {
        if (wasteScore >= 80) return 'High Priority';
        if (wasteScore >= 60) return 'Moderate Priority';
        if (wasteScore >= 40) return 'Low Priority';
        return 'Good';
      };
      aValue = getPriorityLevel(a.wasteScore || 0);
      bValue = getPriorityLevel(b.wasteScore || 0);
    } else {
      aValue = a[sortField as keyof EC2Instance] as string | number;
      bValue = b[sortField as keyof EC2Instance] as string | number;
    }
    
    if (typeof aValue === 'string' && typeof bValue === 'string') {
      return sortDirection === 'asc' 
        ? aValue.localeCompare(bValue)
        : bValue.localeCompare(aValue);
    }
    
    if (typeof aValue === 'number' && typeof bValue === 'number') {
      return sortDirection === 'asc' ? aValue - bValue : bValue - aValue;
    }
    
    return 0;
  });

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
                    EC2 Instance Management
                  </Heading>
                  <Text color="gray.600">
                    Monitor and optimize your AWS instances with AI-powered insights
                  </Text>
                </Box>
                <Button
                  leftIcon={<RefreshCw size={16} />}
                  onClick={() => refetch()}
                  isLoading={isLoading}
                  bg="#280883"
                  color="white"
                  _hover={{ bg: "#200666" }}
                >
                  Refresh
                </Button>
              </Flex>
            </CardBody>
          </Card>

          {/* Summary Bar */}
          <Card>
            <CardBody>
              <Grid templateColumns="repeat(4, 1fr)" gap={6}>
                <Box textAlign="center">
                  <Text fontSize="2xl" fontWeight="bold" color="gray.800">
                    ${instances.reduce((sum, i) => sum + (i.costPerHour * 24 * 30), 0).toFixed(2)}
                  </Text>
                  <Text fontSize="sm" color="gray.600">Monthly Spend</Text>
                </Box>
                <Box textAlign="center">
                  <Text fontSize="2xl" fontWeight="bold" color="green.600">
                    ${instances.reduce((sum, i) => {
                      const aiInsights = generateAIInsights(i);
                      return sum + aiInsights.totalSavings;
                    }, 0).toFixed(2)}
                  </Text>
                  <Text fontSize="sm" color="gray.600">Potential Savings</Text>
                </Box>
                <Box textAlign="center">
                  <Tooltip
                    label={
                      <Box p={3} maxW="300px">
                        <VStack align="start" spacing={2}>
                          <Text fontWeight="bold" fontSize="sm">Instances Needing Attention</Text>
                          <Text fontSize="xs">
                            These instances have waste scores &gt;50, indicating:
                            <br/>• Low CPU utilization (&lt;20%)
                            <br/>• Potential for cost optimization
                            <br/>• Consider resizing or stopping
                          </Text>
                          <Text fontSize="xs">
                            Click on instances to see detailed recommendations.
                          </Text>
                        </VStack>
                      </Box>
                    }
                    placement="top"
                    hasArrow
                    bg="gray.800"
                    color="white"
                    borderRadius="md"
                    p={0}
                  >
                    <Box cursor="help">
                      <Text fontSize="2xl" fontWeight="bold" color="orange.600">
                        {instances.filter(i => (i.wasteScore || 0) > 50).length}
                      </Text>
                      <Text fontSize="sm" color="gray.600" textDecoration="underline" textDecorationStyle="dotted">
                        Need Attention
                      </Text>
                    </Box>
                  </Tooltip>
                </Box>
                <Box textAlign="center">
                  <Text fontSize="2xl" fontWeight="bold" color="#280883">
                    {instances.length}
                  </Text>
                  <Text fontSize="sm" color="gray.600">Total Instances</Text>
                </Box>
              </Grid>
            </CardBody>
          </Card>

          {/* Filters */}
          <Card>
            <CardBody>
              <HStack spacing={4} justify="space-between">
                <Grid templateColumns={{ base: '1fr', md: 'repeat(4, 1fr)' }} gap={4} flex={1}>
                  <Select
                    value={selectedRegion}
                    onChange={(e) => setSelectedRegion(e.target.value)}
                  >
                    <option value="all">All Regions</option>
                    {regions.map(region => (
                      <option key={region} value={region}>{region}</option>
                    ))}
                  </Select>
                  <Select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                  >
                    <option value="all">All Types</option>
                    {instanceTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </Select>
                  <Select
                    value={selectedTeam}
                    onChange={(e) => setSelectedTeam(e.target.value)}
                  >
                    <option value="all">All Teams</option>
                    {teams.map(team => (
                      <option key={team} value={team}>{team}</option>
                    ))}
                  </Select>
                  <Select
                    value={selectedState}
                    onChange={(e) => setSelectedState(e.target.value)}
                  >
                    <option value="all">All States</option>
                    {states.map(state => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </Select>
                </Grid>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setSelectedRegion('all');
                    setSelectedType('all');
                    setSelectedTeam('all');
                    setSelectedState('all');
                  }}
                  leftIcon={<Icon as={RefreshCw} size={14} />}
                  borderColor="#280883"
                  color="#280883"
                  _hover={{ bg: "#280883", color: "white" }}
                >
                  Reset Filters
                </Button>
              </HStack>
            </CardBody>
          </Card>

          {/* Table */}
          <Card>
            <CardBody p={0}>
              <Box overflowX="auto">
                <Table variant="simple">
                  <Thead bg={headerBgColor}>
                    <Tr>
                      <Th px={4} py={3}></Th>
                      <Th px={4} py={3}>
                        <HStack spacing={2}>
                          <Text>Name</Text>
                          <IconButton
                            size="xs"
                            icon={<ArrowUpDown size={12} />}
                            onClick={() => handleSort('name')}
                            variant="ghost"
                            aria-label="Sort by name"
                          />
                        </HStack>
                      </Th>
                      <Th px={4} py={3}>
                        <HStack spacing={2}>
                          <Text>Status</Text>
                          <IconButton
                            size="xs"
                            icon={<ArrowUpDown size={12} />}
                            onClick={() => handleSort('state')}
                            variant="ghost"
                            aria-label="Sort by status"
                          />
                        </HStack>
                      </Th>
                      <Th px={4} py={3}>Region</Th>
                      <Th px={4} py={3}>CPU</Th>
                      <Th px={4} py={3}>RAM</Th>
                      <Th px={4} py={3}>GPU</Th>
                      <Th px={4} py={3}>Uptime</Th>
                      <Th px={4} py={3}>
                        <HStack spacing={2}>
                          <Text>Cost/Hour</Text>
                          <IconButton
                            size="xs"
                            icon={<ArrowUpDown size={12} />}
                            onClick={() => handleSort('costPerHour')}
                            variant="ghost"
                            aria-label="Sort by cost"
                          />
                        </HStack>
                      </Th>
                      <Th px={4} py={3}>
                        <HStack spacing={2}>
                          <Text>Waste Score</Text>
                          <IconButton
                            size="xs"
                            icon={<ArrowUpDown size={12} />}
                            onClick={() => handleSort('wasteScore')}
                            variant="ghost"
                            aria-label="Sort by waste score"
                          />
                        </HStack>
                      </Th>
                      <Th px={4} py={3}>
                        <HStack spacing={2}>
                          <Text>Priority</Text>
                          <IconButton
                            size="xs"
                            icon={<ArrowUpDown size={12} />}
                            onClick={() => handleSort('priority')}
                            variant="ghost"
                            aria-label="Sort by priority"
                          />
                        </HStack>
                      </Th>
                    </Tr>
                  </Thead>
                  <Tbody>
                    {sortedInstances.map((instance) => {
                      const isExpanded = expandedRows.has(instance.id);
                      const aiInsights = generateAIInsights(instance);
                      const monthlyCost = instance.costPerHour * 24 * 30;
                      

                      
                      return (
                        <React.Fragment key={instance.id}>
                          <Tr 
                            cursor="pointer" 
                            onClick={() => toggleRowExpansion(instance.id)}
                            _hover={{ bg: rowHoverBgColor }}
                            bg={isExpanded ? 'brand.50' : 'transparent'}
                          >
                            <Td px={4} py={3}>
                              <Icon
                                as={isExpanded ? ChevronDown : ChevronRight}
                                transition="transform 0.2s"
                              />
                            </Td>
                            <Td px={4} py={3}>
                              <VStack align="start" spacing={1}>
                                <Text fontWeight="semibold">{instance.name}</Text>
                                <Text fontSize="sm" color="gray.600">{instance.team || 'N/A'}</Text>
                              </VStack>
                            </Td>
                            <Td px={4} py={3}>
                              <Badge
                                colorScheme={instance.state === 'running' ? 'green' : 'gray'}
                                variant="subtle"
                              >
                                {instance.state}
                              </Badge>
                            </Td>
                            <Td px={4} py={3}>{instance.region}</Td>
                            <Td px={4} py={3}>
                              <VStack align="start" spacing={1}>
                                <HStack spacing={2}>
                                  <Box w="60px" h="6px" bg="gray.200" borderRadius="full" overflow="hidden">
                                    <Box 
                                      h="full" 
                                      bg={(instance.cpuUtilization || 0) > 0.8 ? 'red.500' : (instance.cpuUtilization || 0) > 0.5 ? 'yellow.500' : 'green.500'}
                                      w={`${Math.min((instance.cpuUtilization || 0) * 100, 100)}%`}
                                      borderRadius="full"
                                    />
                                  </Box>
                                  <Text fontSize="sm">{((instance.cpuUtilization || 0) * 100).toFixed(1)}%</Text>
                                </HStack>
                              </VStack>
                            </Td>
                            <Td px={4} py={3}>
                              <VStack align="start" spacing={1}>
                                <HStack spacing={2}>
                                  <Box w="60px" h="6px" bg="gray.200" borderRadius="full" overflow="hidden">
                                    <Box 
                                      h="full" 
                                      bg={(instance.memoryUtilization || 0) > 0.8 ? 'red.500' : (instance.memoryUtilization || 0) > 0.5 ? 'yellow.500' : 'green.500'}
                                      w={`${Math.min((instance.memoryUtilization || 0) * 100, 100)}%`}
                                      borderRadius="full"
                                    />
                                  </Box>
                                  <Text fontSize="sm">{((instance.memoryUtilization || 0) * 100).toFixed(1)}%</Text>
                                </HStack>
                              </VStack>
                            </Td>
                            <Td px={4} py={3}>
                              <VStack align="start" spacing={1}>
                                <HStack spacing={2}>
                                  <Box w="60px" h="6px" bg="gray.200" borderRadius="full" overflow="hidden">
                                    <Box 
                                      h="full" 
                                      bg="gray.400"
                                      w="0%"
                                      borderRadius="full"
                                    />
                                  </Box>
                                  <Text fontSize="sm">N/A</Text>
                                </HStack>
                              </VStack>
                            </Td>
                            <Td px={4} py={3}>
                              <Text fontSize="sm">{formatUptime(instance.uptime || 0)}</Text>
                            </Td>
                            <Td px={4} py={3}>
                              <VStack align="start" spacing={1}>
                                <Text fontWeight="semibold">${instance.costPerHour.toFixed(4)}</Text>
                                <Text fontSize="xs" color="gray.600">per hour</Text>
                              </VStack>
                            </Td>
                            <Td px={4} py={3}>
                              <VStack align="start" spacing={1}>
                                <Badge
                                  colorScheme={
                                    (instance.wasteScore || 0) >= 80 ? 'red' :
                                    (instance.wasteScore || 0) >= 60 ? 'orange' :
                                    (instance.wasteScore || 0) >= 30 ? 'yellow' : 'green'
                                  }
                                  variant="subtle"
                                >
                                  {instance.wasteScore || 0}/100
                                </Badge>
                                             <Text fontSize="xs" color="gray.600">
               ${(aiInsights.totalSavings || 0).toFixed(2)}/month
             </Text>
                              </VStack>
                            </Td>
                            <Td px={4} py={3}>
                              {aiInsights.insights.length > 0 && (
                                <Tooltip
                                  label={
                                    <Box p={3} maxW="300px">
                                      <VStack align="start" spacing={2}>
                                        <Text fontWeight="bold" fontSize="sm">Optimization Opportunity</Text>
                                        <Text fontSize="xs">
                                          This instance has optimization potential based on:
                                          <br/>• Waste Score: {instance.wasteScore}/100
                                          <br/>• CPU Utilization: {((instance.cpuUtilization || 0) * 100).toFixed(1)}%
                                          <br/>• Potential Savings: ${(aiInsights.totalSavings || 0).toFixed(2)}/month
                                        </Text>
                                        <Text fontSize="xs">
                                          Click to expand and see detailed recommendations.
                                        </Text>
                                      </VStack>
                                    </Box>
                                  }
                                  placement="top"
                                  hasArrow
                                  bg="gray.800"
                                  color="white"
                                  borderRadius="md"
                                  p={0}
                                >
                                  <Badge 
                                    colorScheme={
                                      (instance.wasteScore || 0) >= 80 ? 'red' :
                                      (instance.wasteScore || 0) >= 60 ? 'orange' :
                                      (instance.wasteScore || 0) >= 40 ? 'yellow' : 'green'
                                    } 
                                    variant="subtle" 
                                    cursor="help"
                                  >
                                    <HStack spacing={1}>
                                      <Icon as={Lightbulb} size={12} />
                                      <Text>
                                        {(instance.wasteScore || 0) >= 80 ? 'High Priority' :
                                         (instance.wasteScore || 0) >= 60 ? 'Moderate Priority' :
                                         (instance.wasteScore || 0) >= 40 ? 'Low Priority' : 'Good'}
                                      </Text>
                                    </HStack>
                                  </Badge>
                                </Tooltip>
                              )}
                            </Td>
                          </Tr>
                          
                          {/* Expanded Content */}
                          {isExpanded && (
                            <Tr>
                              <Td colSpan={11} p={0}>
                                <Box bg="gray.50" borderLeft="4px solid" borderColor="brand.500">
                                  <Box p={6}>
                                    <Grid templateColumns="repeat(3, 1fr)" gap={6}>
                                      {/* Technical Details */}
                                      <VStack align="start" spacing={3}>
                                        <Text fontSize="sm" fontWeight="semibold" color="gray.700" textTransform="uppercase">
                                          Technical Details
                                        </Text>
                                        <VStack align="start" spacing={2}>
                                          <Text fontSize="sm"><strong>Instance ID:</strong> {instance.id}</Text>
                                          <Text fontSize="sm"><strong>Type:</strong> {instance.instanceType}</Text>
                                          <Text fontSize="sm"><strong>Uptime:</strong> {instance.uptime}h</Text>
                                          <Text fontSize="sm"><strong>Job:</strong> {instance.tags?.jobId || instance.jobId || 'None'}</Text>
                                        </VStack>
                                      </VStack>

                                      {/* Usage Metrics */}
                                      <VStack align="start" spacing={3}>
                                        <Text fontSize="sm" fontWeight="semibold" color="gray.700" textTransform="uppercase">
                                          Usage Metrics
                                        </Text>
                                        <VStack align="start" spacing={2}>
                                          <Text fontSize="sm"><strong>CPU Average:</strong> {((instance.cpuUtilization || 0) * 100).toFixed(1)}%</Text>
                                          <Text fontSize="sm"><strong>Memory Average:</strong> {((instance.memoryUtilization || 0) * 100).toFixed(1)}%</Text>
                                          <Tooltip
                                            label={
                                              <Box p={3} maxW="400px">
                                                <VStack align="start" spacing={3}>
                                                  <Text fontWeight="bold" fontSize="sm">Waste Score: {instance.wasteScore}/100</Text>
                                                  <Text fontSize="xs">
                                                    <strong>How it&apos;s calculated:</strong><br/>
                                                    • Based on CPU utilization from AWS CloudWatch<br/>
                                                    • Memory utilization often shows 0% (AWS limitation)<br/>
                                                    • Score ranges: 10 (efficient) to 80 (very wasteful)
                                                  </Text>
                                                  <Text fontSize="xs">
                                                    <strong>Score interpretation:</strong><br/>
                                                    • <strong>10:</strong> Good utilization (≥40% CPU)<br/>
                                                    • <strong>30:</strong> Medium utilization (20-40% CPU)<br/>
                                                    • <strong>60:</strong> Low utilization (10-20% CPU)<br/>
                                                    • <strong>80:</strong> Very low utilization (&lt;10% CPU)
                                                  </Text>
                                                  <Text fontSize="xs">
                                                    <strong>Recommended actions:</strong><br/>
                                                    • Score 10-30: Monitor and optimize<br/>
                                                    • Score 60: Consider resizing instance<br/>
                                                    • Score 80: Stop or terminate instance
                                                  </Text>
                                                </VStack>
                                              </Box>
                                            }
                                            placement="top"
                                            hasArrow
                                            bg="gray.800"
                                            color="white"
                                            borderRadius="md"
                                            p={0}
                                          >
                                            <Text fontSize="sm" cursor="help" textDecoration="underline" textDecorationStyle="dotted">
                                              <strong>Waste Score:</strong> {instance.wasteScore}/100
                                            </Text>
                                          </Tooltip>
                                          <Text fontSize="sm"><strong>Potential Savings:</strong> ${(aiInsights.totalSavings || 0).toFixed(2)}/month</Text>
                                        </VStack>
                                      </VStack>

                                      {/* Cost Breakdown */}
                                      <VStack align="start" spacing={3}>
                                        <Text fontSize="sm" fontWeight="semibold" color="gray.700" textTransform="uppercase">
                                          Cost Analysis
                                        </Text>
                                        <VStack align="start" spacing={2}>
                                          <Text fontSize="sm"><strong>Hourly Cost:</strong> ${instance.costPerHour.toFixed(4)}</Text>
                                          <Text fontSize="sm"><strong>Daily Cost:</strong> ${(instance.costPerHour * 24).toFixed(2)}</Text>
                                          <Text fontSize="sm"><strong>Monthly Cost:</strong> ${monthlyCost.toFixed(2)}</Text>
                                          <Text fontSize="sm"><strong>Potential Savings:</strong> ${aiInsights.totalSavings.toFixed(2)}/month</Text>
                                        </VStack>
                                      </VStack>
                                    </Grid>

                                    {/*Recommendations */}
                                    {(aiInsights.recommendations.length > 0 || aiInsights.insights.length > 0) && (
                                      <Box mt={6} p={4} bg="white" borderRadius="lg" border="1px solid" borderColor="gray.200">
                                        <HStack mb={4} justify="space-between">
                                          <HStack>
                                            <Icon as={Lightbulb} color="brand.500" />
                                            <Text fontSize="lg" fontWeight="semibold" color="brand.600">
                                              Analysis
                                            </Text>
                                          </HStack>
                                          <HStack spacing={2}>
                                            <Badge 
                                              colorScheme={
                                                aiInsights.priority === 'critical' ? 'red' :
                                                aiInsights.priority === 'high' ? 'orange' :
                                                aiInsights.priority === 'medium' ? 'yellow' : 'green'
                                              } 
                                              variant="subtle"
                                            >
                                              {aiInsights.priority.toUpperCase()} Priority
                                            </Badge>
                                            <Badge colorScheme="blue" variant="subtle">
                                              {aiInsights.confidenceScore}% Confidence
                                            </Badge>
                                          </HStack>
                                        </HStack>
                                        
                                        {/* Plain Language Insights */}
                                        {aiInsights.plainInsights && aiInsights.plainInsights.length > 0 && (
                                          <Box mb={4} p={3} bg="green.50" borderRadius="md" border="1px solid" borderColor="green.200">
                                            <VStack align="start" spacing={2}>
                                              <Text fontSize="sm" fontWeight="semibold" color="green.800">
                                                Quick Summary:
                                              </Text>
                                              {aiInsights.plainInsights.map((insight, index) => (
                                                <HStack key={index} spacing={2}>
                                                  <Icon as={Info} size={14} color="green.500" />
                                                  <Text fontSize="sm" color="green.700">
                                                    {insight}
                                                  </Text>
                                                </HStack>
                                              ))}
                                            </VStack>
                                          </Box>
                                        )}

                                        {/* Insights Summary */}
                                        {aiInsights.insights.length > 0 && (
                                          <Box mb={4} p={3} bg="blue.50" borderRadius="md" border="1px solid" borderColor="blue.200">
                                            <VStack align="start" spacing={2}>
                                              <Text fontSize="sm" fontWeight="semibold" color="blue.800">
                                                Key Insights:
                                              </Text>
                                              {aiInsights.insights.map((insight, index) => (
                                                <HStack key={index} spacing={2}>
                                                  <Icon 
                                                    as={
                                                      insight.type === 'critical' ? AlertTriangle :
                                                      insight.type === 'warning' ? AlertCircle :
                                                      Info
                                                    } 
                                                    size={14} 
                                                    color={
                                                      insight.type === 'critical' ? 'red.500' :
                                                      insight.type === 'warning' ? 'orange.500' :
                                                      'blue.500'
                                                    }
                                                  />
                                                  <Text fontSize="sm" color="blue.700">
                                                    <strong>{insight.title}:</strong> {insight.description}
                                                  </Text>
                                                </HStack>
                                              ))}
                                            </VStack>
                                          </Box>
                                        )}
                                        
                                        {/* Recommendations */}
                                        {aiInsights.recommendations.length > 0 && (
                                          <>
                                            <VStack align="start" spacing={3}>
                                              {aiInsights.recommendations.map((rec, index) => (
                                                <Box key={index} p={4} bg="gray.50" borderRadius="md" w="full" border="1px solid" borderColor="gray.200">
                                                  <HStack justify="space-between" mb={3}>
                                                    <HStack spacing={2}>
                                                      <Text fontWeight="semibold" fontSize="md">{rec.title}</Text>
                                                      <Badge 
                                                        colorScheme={
                                                          rec.urgency === 'immediate' ? 'red' :
                                                          rec.urgency === 'high' ? 'orange' :
                                                          rec.urgency === 'medium' ? 'yellow' : 'green'
                                                        } 
                                                        variant="subtle"
                                                        fontSize="xs"
                                                      >
                                                        {rec.urgency.toUpperCase()}
                                                      </Badge>
                                                    </HStack>
                                                    <VStack align="end" spacing={1}>
                                                      <Badge colorScheme="green" variant="subtle" fontSize="sm">
                                                        Save ${rec.savings.toFixed(2)}/month
                                                      </Badge>
                                                      <Text fontSize="xs" color="gray.500">
                                                        {rec.confidence} confidence
                                                      </Text>
                                                    </VStack>
                                                  </HStack>
                                                  <Text fontSize="sm" color="gray.700" mb={3}>{rec.description}</Text>
                                                  
                                                  {/* Action Type Indicator */}
                                                  <HStack spacing={2}>
                                                    <Icon 
                                                      as={
                                                        rec.action === 'terminate' ? Trash2 :
                                                        rec.action === 'resize' ? Move :
                                                        rec.action === 'schedule' ? Clock :
                                                        rec.action === 'spot' ? Zap :
                                                        rec.action === 'reserved' ? Shield : Settings
                                                      } 
                                                      size={12} 
                                                      color="gray.500"
                                                    />
                                                    <Text fontSize="xs" color="gray.500" textTransform="uppercase" fontWeight="medium">
                                                      {rec.action === 'terminate' ? 'Termination' :
                                                       rec.action === 'resize' ? 'Resizing' :
                                                       rec.action === 'schedule' ? 'Scheduling' :
                                                       rec.action === 'spot' ? 'Spot Instance' :
                                                       rec.action === 'reserved' ? 'Reserved Instance' : 'Optimization'}
                                                    </Text>
                                                  </HStack>
                                                </Box>
                                              ))}
                                            </VStack>

                                            {/* Action Buttons */}
                                            <HStack mt={6} spacing={3} justify="space-between">
                                              <HStack spacing={3}>
                                                {aiInsights.actions.map((action, index) => (
                                                  <Button
                                                    key={index}
                                                    size="sm"
                                                    variant={action.variant as "solid" | "outline" | "ghost"}
                                                    colorScheme={action.colorScheme as "red" | "orange" | "gray"}
                                                    leftIcon={
                                                      <Icon 
                                                        as={
                                                          action.action === 'terminate' ? Trash2 :
                                                          action.action === 'resize' ? Move :
                                                          action.action === 'schedule' ? Clock :
                                                          action.action === 'optimize' ? Zap :
                                                          action.action === 'review' ? Eye : Settings
                                                        } 
                                                        size={14} 
                                                      />
                                                    }
                                                  >
                                                    {action.label}
                                                  </Button>
                                                ))}
                                              </HStack>
                                              
                                              {/* Total Savings Summary */}
                                              <VStack align="end" spacing={1}>
                                                <Text fontSize="sm" color="gray.600">Total Potential Savings:</Text>
                                                <Text fontSize="lg" fontWeight="bold" color="green.600">
                                                  ${aiInsights.totalSavings.toFixed(2)}/month
                                                </Text>
                                              </VStack>
                                            </HStack>
                                          </>
                                        )}

                                        {/* No Recommendations Message */}
                                        {aiInsights.recommendations.length === 0 && aiInsights.insights.length > 0 && (
                                          <Box p={4} bg="green.50" borderRadius="md" border="1px solid" borderColor="green.200">
                                            <HStack spacing={2}>
                                              <Icon as={Info} color="green.500" />
                                              <Text fontSize="sm" color="green.700">
                                                This instance is well-optimized! The insights above show good resource utilization and operational efficiency.
                                              </Text>
                                            </HStack>
                                          </Box>
                                        )}
                                      </Box>
                                    )}
                                  </Box>
                                </Box>
                              </Td>
                            </Tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </Tbody>
                </Table>
              </Box>
            </CardBody>
          </Card>
        </VStack>
      </Box>
    </Box>
  );
};

export default EC2InstanceTable; 