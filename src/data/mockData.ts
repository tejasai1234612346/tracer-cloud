import { EC2Instance, DashboardSummary, WasteAnalysis } from '../types';

// Mock EC2 instances for development and fallback
export const mockEC2Instances: EC2Instance[] = [
  {
    id: 'i-1234567890abcdef0',
    name: 'Production Web Server',
    instanceType: 't3.medium',
    state: 'running',
    region: 'us-east-1',
    availabilityZone: 'us-east-1a',
    launchTime: new Date('2024-01-01'),
    uptime: 720, // 30 days
    costPerHour: 0.0416,
    cpuUtilization: 0.45,
    memoryUtilization: 0.65,
    wasteScore: 15, // Low waste score due to good utilization
    tags: {
      Name: 'Production Web Server',
      Environment: 'production',
      Team: 'web-team'
    },
    team: 'web-team',
    jobId: 'web-001',
    owner: 'john.doe@example.com'
  },
  {
    id: 'i-0987654321fedcba0',
    name: 'Development Database',
    instanceType: 't3.large',
    state: 'running',
    region: 'us-east-1',
    availabilityZone: 'us-east-1b',
    launchTime: new Date('2024-01-15'),
    uptime: 360, // 15 days
    costPerHour: 0.0832,
    cpuUtilization: 0.25,
    memoryUtilization: 0.55,
    wasteScore: 35, // Medium waste score due to low CPU utilization
    tags: {
      Name: 'Development Database',
      Environment: 'development',
      Team: 'db-team'
    },
    team: 'db-team',
    jobId: 'db-001',
    owner: 'jane.smith@example.com'
  },
  {
    id: 'i-abcdef1234567890',
    name: 'EU Production API Server',
    instanceType: 't3.xlarge',
    state: 'running',
    region: 'eu-west-1',
    availabilityZone: 'eu-west-1a',
    launchTime: new Date('2024-01-10'),
    uptime: 480, // 20 days
    costPerHour: 0.1664,
    cpuUtilization: 0.75,
    memoryUtilization: 0.85,
    wasteScore: 10, // Low waste score due to excellent utilization
    tags: {
      Name: 'EU Production API Server',
      Environment: 'production',
      Team: 'api-team'
    },
    team: 'api-team',
    jobId: 'api-001',
    owner: 'alice.johnson@example.com'
  },
  {
    id: 'i-fedcba0987654321',
    name: 'EU Development Cache',
    instanceType: 't3.medium',
    state: 'running',
    region: 'eu-west-1',
    availabilityZone: 'eu-west-1b',
    launchTime: new Date('2024-01-20'),
    uptime: 240, // 10 days
    costPerHour: 0.0416,
    cpuUtilization: 0.15,
    memoryUtilization: 0.35,
    wasteScore: 65, // High waste score due to low utilization
    tags: {
      Name: 'EU Development Cache',
      Environment: 'development',
      Team: 'cache-team'
    },
    team: 'cache-team',
    jobId: 'cache-001',
    owner: 'bob.wilson@example.com'
  }
];

// Mock Dashboard Summary
export const mockDashboardSummary: DashboardSummary = {
  totalInstances: 5,
  runningInstances: 5,
  totalCost: 1250.75,
  projectedMonthlyCost: 1250.75,
  dailyBurnRate: 41.69,
  totalWaste: 312.69,
  potentialSavings: 187.61,
  costSource: 'calculated',
  costSourceDescription: 'Calculated from instance hourly rates'
};

// Mock Waste Analysis
export const mockWasteAnalysis: WasteAnalysis = {
  lowUtilization: 2,
  idleInstances: 0,
  oversizedInstances: 1,
  totalWaste: 312.69,
  potentialSavings: 187.61
}; 