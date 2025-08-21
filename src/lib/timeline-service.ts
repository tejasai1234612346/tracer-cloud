import {
  GetMetricStatisticsCommand,
  GetMetricStatisticsCommandInput
} from '@aws-sdk/client-cloudwatch';
import { cloudWatchClients, AWS_REGIONS } from './aws-config';
import { EC2Instance } from '../types';
import { format, subDays, startOfDay, endOfDay } from 'date-fns';

export interface TimelineDataPoint {
  timestamp: string;
  cpuUtilization: number;
  memoryUtilization: number;
  gpuUtilization?: number;
}

export interface TimelineResponse {
  data: TimelineDataPoint[];
  summary?: {
    cpu: { average: number; max: number; min: number; current: number };
    memory: { average: number; max: number; min: number; current: number };
    gpu?: { average: number; max: number; min: number; current: number };
  };
}

export interface MetricDataPoint {
  timestamp: Date;
  value: number;
}

export interface InstanceMetrics {
  instanceId: string;
  instanceName: string;
  cpuMetrics: MetricDataPoint[];
  memoryMetrics: MetricDataPoint[];
}

// Get metric data for a specific instance
async function getInstanceMetric(
  instanceId: string,
  metricName: string,
  startTime: Date = new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
  endTime: Date = new Date()
): Promise<MetricDataPoint[]> {
  try {
    // Calculate time range in seconds
    const timeRangeSeconds = Math.floor((endTime.getTime() - startTime.getTime()) / 1000);
    
    // Calculate period to stay under 1440 datapoints
    // Add some buffer by targeting 1000 datapoints max
    const period = Math.max(
      300, // Minimum 5 minutes
      Math.ceil(timeRangeSeconds / 1000) * 60 // Round up to nearest minute
    );

    const input: GetMetricStatisticsCommandInput = {
      Namespace: 'AWS/EC2',
      MetricName: metricName,
      Dimensions: [
        {
          Name: 'InstanceId',
          Value: instanceId
        }
      ],
      StartTime: startTime,
      EndTime: endTime,
      Period: period,
      Statistics: ['Average']
    };

    // Find the region for this instance
    const region = AWS_REGIONS.find(r => instanceId.startsWith(`i-`) && cloudWatchClients[r]);
    if (!region) {
      console.error(`Could not determine region for instance ${instanceId}`);
      return [];
    }

    const command = new GetMetricStatisticsCommand(input);
    const response = await cloudWatchClients[region].send(command);

    if (!response.Datapoints) {
      return [];
    }

    return response.Datapoints.map(point => ({
      timestamp: point.Timestamp || new Date(),
      value: point.Average || 0
    })).sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  } catch (error) {
    console.error(`Failed to get ${metricName} metrics for instance ${instanceId}:`, error);
    return [];
  }
}

// Get timeline data for all instances
export async function getTimelineData(instances: EC2Instance[], days: number = 7): Promise<TimelineResponse> {
  try {
    const endDate = new Date();
    const startDate = subDays(endDate, days);
    const instanceMetrics: InstanceMetrics[] = [];

    // Process instances in parallel, grouped by region
    await Promise.all(
      AWS_REGIONS.map(async (region) => {
        const regionInstances = instances.filter(instance => instance.region === region);
        
        await Promise.all(
          regionInstances.map(async (instance) => {
            try {
              const [cpuMetrics, memoryMetrics] = await Promise.all([
                getInstanceMetric(instance.id, 'CPUUtilization', startDate, endDate),
                getInstanceMetric(instance.id, 'MemoryUtilization', startDate, endDate)
              ]);

              instanceMetrics.push({
                instanceId: instance.id,
                instanceName: instance.name,
                cpuMetrics,
                memoryMetrics
              });
            } catch (error) {
              console.error(`Failed to get metrics for instance ${instance.id}:`, error);
            }
          })
        );
      })
    );

    // Combine all metrics into a timeline
    const timelineData = combineMetricsIntoTimeline(instanceMetrics);
    const summary = calculateTimelineSummary(timelineData);

    return { data: timelineData, summary };
  } catch (error) {
    console.error('Failed to get timeline data:', error);
    return { 
      data: [], 
      summary: { 
        cpu: { average: 0, max: 0, min: 0, current: 0 },
        memory: { average: 0, max: 0, min: 0, current: 0 }
      } 
    };
  }
}

// Helper function to combine metrics from all instances
function combineMetricsIntoTimeline(instanceMetrics: InstanceMetrics[]): TimelineDataPoint[] {
  const timelineMap = new Map<string, { cpuValues: number[]; memoryValues: number[] }>();

  // Collect all values for each timestamp
  instanceMetrics.forEach(({ cpuMetrics, memoryMetrics }) => {
    cpuMetrics.forEach(({ timestamp, value }) => {
      const timeKey = timestamp.toISOString();
      const existing = timelineMap.get(timeKey) || { cpuValues: [], memoryValues: [] };
      existing.cpuValues.push(value);
      timelineMap.set(timeKey, existing);
    });
    
    memoryMetrics.forEach(({ timestamp, value }) => {
      const timeKey = timestamp.toISOString();
      const existing = timelineMap.get(timeKey) || { cpuValues: [], memoryValues: [] };
      existing.memoryValues.push(value);
      timelineMap.set(timeKey, existing);
    });
  });

  // Calculate average for each timestamp
  return Array.from(timelineMap.entries())
    .map(([timestamp, { cpuValues, memoryValues }]) => ({
      timestamp,
      cpuUtilization: cpuValues.length > 0 ? cpuValues.reduce((sum, val) => sum + val, 0) / cpuValues.length : 0,
      memoryUtilization: memoryValues.length > 0 ? memoryValues.reduce((sum, val) => sum + val, 0) / memoryValues.length : 0
    }))
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
}

// Helper function to calculate summary statistics
function calculateTimelineSummary(timelineData: TimelineDataPoint[]): TimelineResponse['summary'] {
  if (timelineData.length === 0) {
    return { 
      cpu: { average: 0, max: 0, min: 0, current: 0 },
      memory: { average: 0, max: 0, min: 0, current: 0 }
    };
  }

  const cpuValues = timelineData.map(point => point.cpuUtilization);
  const memoryValues = timelineData.map(point => point.memoryUtilization);

  return {
    cpu: {
      average: cpuValues.reduce((sum, val) => sum + val, 0) / cpuValues.length,
      max: Math.max(...cpuValues),
      min: Math.min(...cpuValues),
      current: cpuValues[cpuValues.length - 1]
    },
    memory: {
      average: memoryValues.reduce((sum, val) => sum + val, 0) / memoryValues.length,
      max: Math.max(...memoryValues),
      min: Math.min(...memoryValues),
      current: memoryValues[memoryValues.length - 1]
    }
  };
}

// Get timeline data for a specific instance
export async function getInstanceTimeline(
  instanceId: string,
  days: number = 7
): Promise<TimelineResponse> {
  try {
    const endDate = new Date();
    const startDate = subDays(endDate, days);

    const [cpuMetrics, memoryMetrics] = await Promise.all([
      getInstanceMetric(instanceId, 'CPUUtilization', startDate, endDate),
      getInstanceMetric(instanceId, 'MemoryUtilization', startDate, endDate),
    ]);

    // Combine metrics into timeline data
    const timelineData = combineSingleInstanceMetrics(
      instanceId,
      'Instance',
      cpuMetrics,
      memoryMetrics
    );

    const summary = calculateTimelineSummary(timelineData);

    return {
      data: timelineData,
      summary,
    };

  } catch (error) {
    console.error(`Error fetching timeline for instance ${instanceId}:`, error);
    throw new Error(`Failed to fetch timeline for instance ${instanceId}`);
  }
}

// Combine metrics for a single instance
function combineSingleInstanceMetrics(
  instanceId: string,
  instanceName: string,
  cpuMetrics: MetricDataPoint[],
  memoryMetrics: MetricDataPoint[]
): TimelineDataPoint[] {
  const timelineMap = new Map<string, TimelineDataPoint>();

  // Helper function to add metric to timeline
  const addMetric = (metrics: MetricDataPoint[], field: keyof TimelineDataPoint) => {
    metrics.forEach((metric) => {
      const timestamp = format(metric.timestamp, 'yyyy-MM-dd HH:mm:ss');
      const existing = timelineMap.get(timestamp) || {
        timestamp,
        cpuUtilization: 0,
        memoryUtilization: 0,
        networkIn: 0,
        networkOut: 0,
        diskRead: 0,
        diskWrite: 0,
        instanceId,
        instanceName,
      };

      (existing as Record<keyof TimelineDataPoint, number | string>)[field] = metric.value;
      timelineMap.set(timestamp, existing);
    });
  };

  addMetric(cpuMetrics, 'cpuUtilization');
  addMetric(memoryMetrics, 'memoryUtilization');

  return Array.from(timelineMap.values())
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
} 