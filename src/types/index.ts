// EC2 Instance Types
export interface EC2Instance {
  id: string;
  name: string;
  instanceType: string;
  state: 'running' | 'stopped' | 'terminated' | 'pending' | 'stopping';
  region: string;
  availabilityZone: string;
  launchTime: Date;
  uptime: number; // in hours
  costPerHour: number;
  tags: Record<string, string>;
  team?: string;
  jobId?: string;
  owner?: string;
  cpuUtilization?: number; // CPU utilization percentage
  memoryUtilization?: number; // Memory utilization percentage
  wasteScore?: number; // Waste score for cost optimization
}

// Instance Metrics
export interface InstanceMetrics {
  instanceId: string;
  timestamp: Date;
  cpuUtilization: number; // percentage
  memoryUtilization: number; // percentage
  networkIn: number; // bytes
  networkOut: number; // bytes
  diskRead: number; // bytes
  diskWrite: number; // bytes
}

// Cost Data
export interface CostData {
  instanceId: string;
  date: Date;
  cost: number;
  region: string;
  instanceType: string;
  team?: string;
  jobId?: string;
}

// Cost Breakdown Data for charts and analysis
export interface CostBreakdownData {
  regionData: Array<{ name: string; value: number; color: string }>;
  instanceTypeData: Array<{ name: string; value: number; color: string }>;
  dailyTrend: Array<{ date: string; cost: number }>;
  totals: {
    regionCost: number;
    instanceTypeCost: number;
  };
}

// Dashboard Cost Data
export interface DashboardCostData {
  totalCost: number;
  regionCosts: Record<string, number>;
  instanceTypeCosts: Record<string, number>;
  dailyTrends: Array<{ date: string; cost: number }>;
}

// Waste Analysis
export interface WasteAnalysis {
  lowUtilization: number;
  idleInstances: number;
  oversizedInstances: number;
  totalWaste: number;
  potentialSavings: number;
}

// Dashboard Summary
export interface DashboardSummary {
  totalInstances: number;
  runningInstances: number;
  totalCost: number;
  projectedMonthlyCost: number;
  dailyBurnRate: number;
  totalWaste: number;
  potentialSavings: number;
  costSource?: 'real' | 'calculated' | 'mixed';
  costSourceDescription?: string;
}

// Dashboard Data
export interface DashboardData {
  summary: DashboardSummary;
  wasteAnalysis: WasteAnalysis;
  recentInstances: EC2Instance[];
  costData?: DashboardCostData;
}

// Filter Options
export interface FilterOptions {
  region?: string;
  instanceType?: string;
  team?: string;
  state?: string;
  dateRange?: {
    start: Date;
    end: Date;
  };
}

// Chart Data
export interface ChartDataPoint {
  date: string;
  value: number;
  label?: string;
}

export interface ChartData {
  name: string;
  data: ChartDataPoint[];
} 