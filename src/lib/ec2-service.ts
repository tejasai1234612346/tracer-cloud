import { DescribeInstancesCommand, Instance } from '@aws-sdk/client-ec2';
import { GetMetricStatisticsCommand, Statistic } from '@aws-sdk/client-cloudwatch';
import { ec2Clients, cloudWatchClients, AWS_REGIONS, AWSRegion } from './aws-config';
import { EC2Instance } from '../types';
import { subDays } from 'date-fns';

// Get EC2 instances from all configured regions
export async function getEC2Instances(): Promise<EC2Instance[]> {
  const allInstances: EC2Instance[] = [];
  const errors: Record<string, string> = {};

  await Promise.all(
    AWS_REGIONS.map(async (region) => {
      try {
        console.log(`Fetching instances from region: ${region}`);
        const command = new DescribeInstancesCommand({});
        const response = await ec2Clients[region].send(command);

        if (response.Reservations) {
          for (const reservation of response.Reservations) {
            if (reservation.Instances) {
              const instances = reservation.Instances
                .map(instance => transformInstanceToEC2Instance(instance, region))
                .filter((instance): instance is EC2Instance => instance !== null);
              console.log(`Found ${instances.length} instances in ${region}`);
              allInstances.push(...instances);
            }
          }
        }
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        console.error(`Failed to fetch instances from ${region}:`, errorMessage);
        errors[region] = errorMessage;
      }
    })
  );

  // If we have errors but also some instances, log the errors but return the instances we have
  if (Object.keys(errors).length > 0) {
    console.error('Errors fetching instances from some regions:', errors);
  }

  // If we have no instances at all, throw an error
  if (allInstances.length === 0 && Object.keys(errors).length > 0) {
    throw new Error(`Failed to fetch instances from any region: ${JSON.stringify(errors)}`);
  }

  return allInstances;
}

// Transform AWS Instance to our EC2Instance type
function transformInstanceToEC2Instance(instance: Instance, region: AWSRegion): EC2Instance | null {
  if (!instance.InstanceId) return null;

  const tags = instance.Tags?.reduce((acc, tag) => {
    if (tag.Key && tag.Value) {
      acc[tag.Key] = tag.Value;
    }
    return acc;
  }, {} as Record<string, string>) || {};

  // Handle instance state with proper type checking
  let instanceState: EC2Instance['state'] = 'stopped'; // Default fallback
  if (instance.State?.Name) {
    switch (instance.State.Name) {
      case 'pending':
      case 'running':
      case 'stopped':
      case 'stopping':
      case 'terminated':
        instanceState = instance.State.Name;
        break;
      default:
        instanceState = 'stopped'; // Fallback for unknown states
    }
  }

  return {
    id: instance.InstanceId,
    name: tags['Name'] || instance.InstanceId,
    instanceType: instance.InstanceType || 'unknown',
    state: instanceState,
    region: region,
    availabilityZone: instance.Placement?.AvailabilityZone || `${region}a`,
    launchTime: instance.LaunchTime || new Date(),
    uptime: instance.LaunchTime ? Math.floor((Date.now() - instance.LaunchTime.getTime()) / (1000 * 60 * 60)) : 0,
    costPerHour: getEstimatedCostPerHour(instance.InstanceType || ''),
    tags,
    team: tags['Team'] || tags['team'],
    jobId: tags['JobId'] || tags['jobid'] || tags['job-id'],
    owner: tags['Owner'] || tags['owner'],
  };
}

// NEW waste score calculation V2
function calculateWasteScore(cpuUtilization: number, memoryUtilization: number, instanceType: string, uptime: number, costPerHour: number): number {
  let score = 0;

  // CPU waste (max 40 pts)
  if (cpuUtilization < 0.1) score += 40;
  else if (cpuUtilization < 0.3) score += 25;
  else if (cpuUtilization < 0.5) score += 10;

  // Memory waste (max 25 pts)
  if (memoryUtilization < 0.2) score += 25;
  else if (memoryUtilization < 0.4) score += 15;
  else if (memoryUtilization < 0.6) score += 5;

  // Oversized instance penalty (max 20 pts)
  if (instanceType.includes("xlarge") || instanceType.includes("2xlarge") || instanceType.includes("4xlarge")) {
    score += 20;
  } else if (instanceType.includes("large")) {
    score += 10;
  }

  // Long uptime penalty (max 15 pts)
  if (uptime > 24 * 30) score += 15; // > 30 days
  else if (uptime > 24 * 7) score += 5; // > 7 days

  // Scale by cost: expensive instances waste "hurt" more
  if (costPerHour > 0.2) score *= 1.5;

  return Math.min(100, score);
}

// Removed calculateEstimatedSavings function - now using recommendation-based potential savings

// Get estimated cost per hour based on instance type
function getEstimatedCostPerHour(instanceType: string): number {
  const costMap: Record<string, number> = {
    // T3 instances (burstable)
    't3.micro': 0.0104,
    't3.small': 0.0208,
    't3.medium': 0.0416,
    't3.large': 0.0832,
    't3.xlarge': 0.1664,
    't3.2xlarge': 0.3328,
    
    // M5 instances (general purpose)
    'm5.large': 0.096,
    'm5.xlarge': 0.192,
    'm5.2xlarge': 0.384,
    'm5.4xlarge': 0.768,
    'm5.8xlarge': 1.536,
    'm5.12xlarge': 2.304,
    'm5.16xlarge': 3.072,
    'm5.24xlarge': 4.608,
    
    // C5 instances (compute optimized)
    'c5.large': 0.085,
    'c5.xlarge': 0.17,
    'c5.2xlarge': 0.34,
    'c5.4xlarge': 0.68,
    'c5.9xlarge': 1.53,
    'c5.12xlarge': 2.04,
    'c5.18xlarge': 3.06,
    'c5.24xlarge': 4.08,
    
    // C7i instances (7th gen compute optimized)
    'c7i.large': 0.0855,
    'c7i.xlarge': 0.171,
    'c7i.2xlarge': 0.342,
    'c7i.4xlarge': 0.684,
    'c7i.8xlarge': 1.368,
    'c7i.12xlarge': 2.052,
    'c7i.16xlarge': 2.736,
    'c7i.24xlarge': 4.104,
    'c7i.32xlarge': 5.472,
    'c7i.48xlarge': 8.208,
    
    // C7i-flex instances (flexible compute optimized)
    'c7i-flex.large': 0.0855,
    'c7i-flex.xlarge': 0.171,
    'c7i-flex.2xlarge': 0.342,
    'c7i-flex.4xlarge': 0.684,
    'c7i-flex.8xlarge': 1.368,
    'c7i-flex.12xlarge': 2.052,
    'c7i-flex.16xlarge': 2.736,
    'c7i-flex.24xlarge': 4.104,
    'c7i-flex.32xlarge': 5.472,
    'c7i-flex.48xlarge': 8.208,
    
    // R5 instances (memory optimized)
    'r5.large': 0.126,
    'r5.xlarge': 0.252,
    'r5.2xlarge': 0.504,
    'r5.4xlarge': 1.008,
    'r5.8xlarge': 2.016,
    'r5.12xlarge': 3.024,
    'r5.16xlarge': 4.032,
    'r5.24xlarge': 6.048,
    
    // R6i instances (6th gen memory optimized)
    'r6i.large': 0.126,
    'r6i.xlarge': 0.252,
    'r6i.2xlarge': 0.504,
    'r6i.4xlarge': 1.008,
    'r6i.8xlarge': 2.016,
    'r6i.12xlarge': 3.024,
    'r6i.16xlarge': 4.032,
    'r6i.24xlarge': 6.048,
    'r6i.32xlarge': 8.064,
    
    // I3 instances (storage optimized)
    'i3.large': 0.156,
    'i3.xlarge': 0.312,
    'i3.2xlarge': 0.624,
    'i3.4xlarge': 1.248,
    'i3.8xlarge': 2.496,
    'i3.16xlarge': 4.992,
    
    // G4 instances (GPU instances)
    'g4dn.xlarge': 0.526,
    'g4dn.2xlarge': 0.752,
    'g4dn.4xlarge': 1.204,
    'g4dn.8xlarge': 2.176,
    'g4dn.12xlarge': 3.912,
    'g4dn.16xlarge': 5.648,
  };

  // If instance type not found, estimate based on pattern
  if (!costMap[instanceType]) {
    console.warn(`Unknown instance type: ${instanceType}, using estimated cost`);
    
    // Try to estimate based on instance type pattern
    if (instanceType.includes('t3.')) {
      return 0.05; // Conservative estimate for t3 instances
    } else if (instanceType.includes('m5.') || instanceType.includes('m6.')) {
      return 0.15; // Conservative estimate for m5/m6 instances
    } else if (instanceType.includes('c5.') || instanceType.includes('c6.')) {
      return 0.12; // Conservative estimate for c5/c6 instances
    } else if (instanceType.includes('r5.') || instanceType.includes('r6.')) {
      return 0.18; // Conservative estimate for r5/r6 instances
    } else {
      return 0.1; // Default fallback
    }
  }

  return costMap[instanceType];
}

// Get CloudWatch metrics for an instance
export async function getInstanceMetrics(
  instanceId: string, 
  metricName: string, 
  period: number = 300,
  startTime: Date = new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
  endTime: Date = new Date()
): Promise<Array<{
  instanceId: string;
  timestamp: Date;
  cpuUtilization: number;
  memoryUtilization: number;
  networkIn: number;
  networkOut: number;
  diskRead: number;
  diskWrite: number;
}>> {
  try {
    const input = {
      Namespace: 'AWS/EC2',
      MetricName: metricName,
      Dimensions: [
        {
          Name: 'InstanceId',
          Value: instanceId,
        },
      ],
      StartTime: startTime,
      EndTime: endTime,
      Period: period,
      Statistics: ['Average', 'Maximum', 'Minimum'] as Statistic[],
    };

    const command = new GetMetricStatisticsCommand(input);
    const response = await cloudWatchClients[AWS_REGIONS[0]].send(command); // Assuming first region for now

    if (!response.Datapoints) {
      return [];
    }

    return response.Datapoints.map(datapoint => ({
      instanceId,
      timestamp: datapoint.Timestamp || new Date(),
      cpuUtilization: metricName === 'CPUUtilization' ? (datapoint.Average || 0) : 0,
      memoryUtilization: metricName === 'MemoryUtilization' ? (datapoint.Average || 0) : 0,
      networkIn: metricName === 'NetworkIn' ? (datapoint.Average || 0) : 0,
      networkOut: metricName === 'NetworkOut' ? (datapoint.Average || 0) : 0,
      diskRead: metricName === 'DiskReadBytes' ? (datapoint.Average || 0) : 0,
      diskWrite: metricName === 'DiskWriteBytes' ? (datapoint.Average || 0) : 0,
    }));
  } catch (error) {
    return [];
  }
}

// Get CPU utilization for an instance
export async function getCPUUtilization(instanceId: string): Promise<number> {
  const metrics = await getInstanceMetrics(instanceId, 'CPUUtilization', 300);
  return metrics.length > 0 ? metrics[metrics.length - 1].cpuUtilization : 0;
}

// Get memory utilization for an instance (if available)
export async function getMemoryUtilization(instanceId: string): Promise<number> {
  const metrics = await getInstanceMetrics(instanceId, 'MemoryUtilization', 300);
  return metrics.length > 0 ? metrics[metrics.length - 1].memoryUtilization : 0;
}

// Get instances with their current metrics
export async function getInstancesWithMetrics(): Promise<EC2Instance[]> {
  try {
    const instances = await getEC2Instances();
    
    // Get metrics for each instance
    const instancesWithMetrics = await Promise.all(
      instances.map(async (instance) => {
        try {
          const [cpuUtilization, memoryUtilization] = await Promise.all([
            getCPUUtilization(instance.id),
            getMemoryUtilization(instance.id),
          ]);

          // Calculate waste score
          const wasteScore = calculateWasteScore(cpuUtilization, memoryUtilization, instance.instanceType, instance.uptime, instance.costPerHour);

          return {
            ...instance,
            cpuUtilization,
            memoryUtilization,
            wasteScore,
            // uptime is preserved from the original instance data
          };
        } catch (error) {
          // If metrics fail for an instance, calculate waste score with default values
          const wasteScore = calculateWasteScore(0, 0, instance.instanceType, instance.uptime, instance.costPerHour);
          
          return {
            ...instance,
            cpuUtilization: 0,
            memoryUtilization: 0,
            wasteScore,
            // uptime is preserved from the original instance data
          };
        }
      })
    );

    return instancesWithMetrics;
  } catch (error) {
    throw new Error(`Failed to get instances with metrics: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
} 