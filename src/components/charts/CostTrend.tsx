'use client';

import React, { useMemo } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Scatter,
} from 'recharts';
import {
  Box,
  Heading,
  HStack,
  VStack,
  ButtonGroup,
  Button,
  IconButton,
  Text,
  Badge,
  useColorModeValue,
} from '@chakra-ui/react';
import { Download, RefreshCw } from 'lucide-react';
import { CostPoint, Anomaly, TimeGranularity } from '../../hooks/useCostOverview';
import { formatUsd, formatTimestamp, formatChartValue } from '../../lib/utils/formatting';

interface CostTrendProps {
  trend24h: CostPoint[];
  trend7d: CostPoint[];
  anomalies: Anomaly[];
  period: TimeGranularity;
  onPeriodChange: (period: TimeGranularity) => void;
  onRefresh: () => void;
}

interface ChartDataPoint extends CostPoint {
  timestamp: string;
  formattedTime: string;
  movingAvg?: number;
}

const CostTrend: React.FC<CostTrendProps> = ({
  trend24h,
  trend7d,
  anomalies,
  period,
  onPeriodChange,
  onRefresh,
}) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  const chartData = useMemo((): ChartDataPoint[] => {
    const currentTrend = period === '24h' ? trend24h : trend7d;
    
    // Calculate moving average
    const movingAvg = currentTrend.map((_, index) => {
      if (index < 2) return undefined;
      const window = currentTrend.slice(index - 2, index + 1);
      return window.reduce((sum, p) => sum + p.cost, 0) / window.length;
    });

    return currentTrend.map((point, index) => ({
      ...point,
      formattedTime: formatTimestamp(point.timestamp, period as '24h' | '7d'),
      movingAvg: movingAvg[index],
    }));
  }, [trend24h, trend7d, period]);

  const anomalyData = useMemo(() => {
    return anomalies.map(anomaly => {
      const point = chartData.find(p => p.timestamp === anomaly.timestamp);
      return point ? { ...point, anomaly: true, severity: anomaly.severity } : null;
    }).filter(Boolean) as (ChartDataPoint & { anomaly: boolean; severity: string })[];
  }, [anomalies, chartData]);

  const handleDownloadCSV = () => {
    const csvContent = [
      'Timestamp,Cost,Region,Instance Type,Team',
      ...chartData.map(point => 
        `${point.timestamp},${point.cost},${point.region || ''},${point.instanceType || ''},${point.team || ''}`
      )
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cost-trend-${period}-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);
  };

  const CustomTooltip = ({ active, payload }: {
    active?: boolean;
    payload?: Array<{ payload: ChartDataPoint & { anomaly?: boolean; severity?: string } }>;
  }) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const anomaly = data.anomaly ? anomalies.find(a => a.timestamp === data.timestamp) : null;
      
      return (
        <Box
          bg="white"
          p={3}
          borderRadius="md"
          border="1px solid"
          borderColor="gray.200"
          shadow="lg"
        >
          <Text fontWeight="bold" mb={1}>
            {data.formattedTime}
          </Text>
          <Text color="blue.600" fontSize="lg" fontWeight="bold">
            {formatUsd(data.cost)}
          </Text>
          {anomaly ? (
            <Box mt={2} p={2} bg="red.50" borderRadius="md" border="1px solid" borderColor="red.200">
              <Text color="red.700" fontSize="sm" fontWeight="medium">
                🚨 Anomaly Detected
              </Text>
              <Text color="red.600" fontSize="xs">
                This cost spike is unusual compared to normal patterns
              </Text>
            </Box>
          ) : (
            <Text color="gray.600" fontSize="sm" mt={1}>
              Normal cost pattern
            </Text>
          )}
        </Box>
      );
    }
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
    >
      <HStack justify="space-between" mb={6}>
        <VStack align="start" spacing={1}>
          <Heading size="md" color="gray.800">
            Cost Trend Analysis
          </Heading>
          <Text fontSize="sm" color="gray.600" fontWeight="medium">
            Daily cost patterns with highlighted anomalies
          </Text>
        </VStack>
        
        <HStack spacing={3}>
          <ButtonGroup size="sm" isAttached variant="outline">
            <Button
              variant={period === '24h' ? 'solid' : 'outline'}
              onClick={() => onPeriodChange('24h')}
            >
              24h
            </Button>
            <Button
              variant={period === '7d' ? 'solid' : 'outline'}
              onClick={() => onPeriodChange('7d')}
            >
              7d
            </Button>
          </ButtonGroup>
          
          {anomalies.length > 0 && (
            <Badge colorScheme="red" size="sm">
              Anomalies: {anomalies.length}
            </Badge>
          )}
          
          <IconButton
            size="sm"
            aria-label="Download CSV"
            variant="outline"
            onClick={handleDownloadCSV}
            icon={<Download size={16} />}
          />
          
          <IconButton
            size="sm"
            aria-label="Refresh"
            variant="outline"
            onClick={onRefresh}
            icon={<RefreshCw size={16} />}
          />
        </HStack>
      </HStack>

      <ResponsiveContainer width="100%" height={400}>
        <LineChart data={chartData} margin={{ top: 20, right: 30, left: 20, bottom: 20 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 0, 0, 0.1)" />
          
          {/* Clean chart without confusing warning bands */}
          
          <XAxis
            dataKey="formattedTime"
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            interval="preserveStartEnd"
          />
          
          <YAxis
            tick={{ fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => formatChartValue(value)}
          />
          
          <Tooltip content={<CustomTooltip />} />
          
          {/* Main cost line */}
          <Line
            type="monotone"
            dataKey="cost"
            stroke="#3182ce"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 6, stroke: '#1e40af', strokeWidth: 2 }}
            name="Cost"
          />
          
          {/* Moving average line */}
          <Line
            type="monotone"
            dataKey="movingAvg"
            stroke="#9ca3af"
            strokeWidth={1}
            strokeDasharray="5 5"
            dot={false}
            name="Moving Average"
          />
          
          {/* Anomaly markers - clear red dots for easy identification */}
          <Scatter
            data={anomalyData}
            fill="#dc2626"
            r={8}
            dataKey="cost"
            name="Anomalies"
          />
        </LineChart>
      </ResponsiveContainer>
      
      {/* Clear legend explaining the chart elements */}
      <Box mt={4} p={3} bg="gray.50" borderRadius="md">
        <HStack spacing={6} justify="center" fontSize="sm">
          <HStack spacing={2}>
            <Box w={3} h={3} bg="#3182ce" borderRadius="full" />
            <Text color="gray.700">Cost Trend</Text>
          </HStack>
          <HStack spacing={2}>
            <Box w={3} h={3} bg="#9ca3af" borderRadius="full" />
            <Text color="gray.700">Moving Average</Text>
          </HStack>
          <HStack spacing={2}>
            <Box w={3} h={3} bg="#dc2626" borderRadius="full" />
            <Text color="gray.700">Anomalies</Text>
          </HStack>
        </HStack>
      </Box>
    </Box>
  );
};

export default CostTrend; 