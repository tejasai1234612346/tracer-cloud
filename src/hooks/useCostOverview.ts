import { useQuery } from '@tanstack/react-query';
import { useInstances } from './useInstances';
import { EC2Instance } from '../types';
import { getTopRegion, getTopTeam, getTopInstance } from '../lib/utils/sharedCalculations';

export type TimeGranularity = '24h' | '7d';

export type CostPoint = {
  timestamp: string;
  cost: number;
  region?: string;
  instanceType?: string;
  team?: string;
};

export type Anomaly = {
  timestamp: string;
  cost: number;
  severity: 'low' | 'med' | 'high';
  driver: {
    type: 'instance' | 'team' | 'region';
    name: string;
    id?: string;
  };
  zScore: number;
};

export type CostOverview = {
  period: TimeGranularity;
  totalCost: number;
  totalCost30d: number; // NEW: 30-day total cost for consistency with costs page
  dailyBurnRate: number;
  projectedMonthEnd: number;
  lastPeriodChangePct: number;
  periodChangePct?: number;  // NEW: period-specific change
  burnChangePct?: number;    // NEW: 24h vs 7d avg change
  monthChangePct?: number;   // NEW: vs last month
  anomalies: Anomaly[];
  trend: CostPoint[];
  trend24h: CostPoint[];
  trend7d: CostPoint[];
  regionBreakdown: Array<{ region: string; cost: number; percentage: number }>;
  lastUpdated: string;
  // New fields for projection
  projectedMonthlySpend: number;
  monthToDateSpend: number;
  budget: number;
  variance: number;
  variancePct: number;
  isOnTrack: boolean;
  // Top drivers
  topRegion?: { name: string; cost: number };
  topInstance?: { name: string; cost: number };
  topTeam?: { name: string; cost: number };
};

export function useCostOverview(period: TimeGranularity = '7d') {
  const { data: instancesData, isLoading: instancesLoading } = useInstances({});
  const instances = instancesData?.data || [];

  return useQuery({
    queryKey: ['costOverview', period, instances.length], // Include instances.length in query key
    queryFn: async (): Promise<CostOverview> => {
      // Wait for instances to be loaded
      if (instancesLoading || instances.length === 0) {
        // If instances are still loading or empty, wait a bit and try again
        await new Promise(resolve => setTimeout(resolve, 100));
        if (instances.length === 0) {
          console.warn('No instances available for cost overview calculation');
        }
      }

      console.log('useCostOverview - Instances data:', {
        instancesLoading,
        instancesCount: instances.length,
        instances: instances.slice(0, 3) // Log first 3 instances
      });

      try {
        // Try to fetch dashboard data first (which includes unified cost data)
        const response = await fetch('/api/dashboard');
        if (response.ok) {
          const dashboardData = await response.json();
          if (dashboardData.success && dashboardData.data) {
            // Transform dashboard data to cost overview format
            return transformDashboardData(dashboardData.data, period, instances);
          }
        }
      } catch (error) {
        console.warn('Failed to fetch dashboard data, trying costs API:', error);
      }

      try {
        // Fallback to costs API
        const response = await fetch(`/api/costs?period=${period}`);
        if (response.ok) {
          const data = await response.json();
          return transformCostData(data, period, instances);
        }
      } catch (error) {
        console.warn('Failed to fetch AWS cost data, using mock data:', error);
      }

      // Final fallback to mock data
      return generateMockCostOverview(period, instances);
    },
    staleTime: 60_000, // 1 minute
    refetchOnWindowFocus: false,
    enabled: !instancesLoading && instances.length > 0, // Only run when instances are loaded
  });
}

interface DashboardData {
  summary: {
    totalCost: number;
    dailyBurnRate: number;
  };
  costData: {
    dailyTrends: Array<{ date: string; cost: number }>;
    regionCosts?: Record<string, number>;
  };
}

function transformDashboardData(dashboardData: DashboardData, period: TimeGranularity, instances: EC2Instance[]): CostOverview {
  // Transform dashboard data to cost overview format
  const summary = dashboardData.summary;
  const costData = dashboardData.costData;
  
  // Transform dailyTrends to CostPoint format
  let trend: CostPoint[];
  
  if (costData?.dailyTrends && costData.dailyTrends.length > 0) {
    // Transform the dailyTrends to CostPoint format
    trend = costData.dailyTrends.map((trendItem) => ({
      timestamp: new Date(trendItem.date).toISOString(),
      cost: trendItem.cost,
      region: 'us-east-1', // Default region, could be enhanced
    }));
  } else {
    // Generate calculated trend data if no dailyTrends available
            trend = generateCalculatedTrendData(summary.dailyBurnRate, period);
  }
  
  // Use the dashboard's daily burn rate directly instead of recalculating
  const dailyBurnRate = summary.dailyBurnRate || 0;
  
  // Create cost overview with the dashboard's daily burn rate
  const costOverview = computeDerivedMetricsWithFixedBurnRate(trend, summary.totalCost || 0, dailyBurnRate, period, instances);
  
  // Override region breakdown with actual region costs from dashboard data
  if (costData?.regionCosts) {
    // Check if region costs are too small
    const regionCostsTotal = Object.values(costData.regionCosts).reduce((sum, cost) => sum + Math.abs(cost as number), 0);
    
    if (regionCostsTotal < 0.01) {
      // If region costs are too small, generate calculated region breakdown
      const calculatedRegionBreakdown = generateCalculatedRegionBreakdown(instances, dailyBurnRate);
      return {
        ...costOverview,
        regionBreakdown: calculatedRegionBreakdown,
      };
    } else {
      // Use real AWS region costs
      const dailyRegionCosts = Object.entries(costData.regionCosts).map(([region, cost]) => ({
        region,
        cost: (cost as number) / 30, // Convert monthly to daily
        percentage: ((cost as number) / (summary.totalCost || 1)) * 100,
      }));
      
      return {
        ...costOverview,
        regionBreakdown: dailyRegionCosts,
      };
    }
  }
  
  return costOverview;
}

function transformCostData(data: { trend?: CostPoint[] }, period: TimeGranularity, instances: EC2Instance[]): CostOverview {
  // Transform AWS data to our format
  const trend: CostPoint[] = data.trend || [];
  const totalCost = trend.reduce((sum, point) => sum + point.cost, 0);
  
  return computeDerivedMetrics(trend, totalCost, period, instances);
}

// Helper function to generate calculated trend data based on daily burn rate
function generateCalculatedTrendData(dailyBurnRate: number, period: TimeGranularity): CostPoint[] {
  const now = new Date();
  const trend: CostPoint[] = [];
  
  // Use deterministic patterns instead of random values for consistent data
  const baseHourlyCost = dailyBurnRate / 24;
  const baseDailyCost = dailyBurnRate;
  
  if (period === '24h') {
    // Generate 24 hourly data points with consistent patterns
    for (let i = 23; i >= 0; i--) {
      const time = new Date(now.getTime() - i * 60 * 60 * 1000);
      const hour = time.getHours();
      
      // Base cost with deterministic variance based on hour
      let cost = baseHourlyCost;
      
      // Add consistent time-based patterns
      if (hour >= 9 && hour <= 17) { // Business hours (9 AM - 5 PM)
        cost *= 1.3; // 30% increase during business hours
      } else if (hour >= 22 || hour <= 6) { // Off hours (10 PM - 6 AM)
        cost *= 0.7; // 30% decrease during off hours
      } else { // Transition hours (6-9 AM, 5-10 PM)
        cost *= 1.0; // Normal cost
      }
      
      // Add specific spikes for anomalies (consistent every time)
      if (hour === 10) { // 10 AM spike
        cost *= 1.5;
      } else if (hour === 15) { // 3 PM spike
        cost *= 1.4;
      } else if (hour === 2) { // 2 AM dip
        cost *= 0.5;
      }
      
      trend.push({
        timestamp: time.toISOString(),
        cost: Math.round(cost * 100) / 100, // Round to 2 decimal places
        region: undefined,
        instanceType: undefined,
        team: undefined,
      });
    }
  } else {
    // Generate 7 daily data points with consistent patterns
    for (let i = 6; i >= 0; i--) {
      const time = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dayOfWeek = time.getDay();
      
      // Base cost with deterministic variance based on day
      let cost = baseDailyCost;
      
      // Add consistent day-based patterns
      if (dayOfWeek === 0 || dayOfWeek === 6) { // Weekend
        cost *= 0.7; // 30% decrease on weekends
      } else if (dayOfWeek === 2) { // Tuesday
        cost *= 1.2; // 20% increase on Tuesday
      } else if (dayOfWeek === 4) { // Thursday
        cost *= 1.1; // 10% increase on Thursday
      } else { // Other weekdays
        cost *= 1.0; // Normal cost
      }
      
      // Add specific day spikes for anomalies (consistent every time)
      if (i === 3) { // 3 days ago spike
        cost *= 1.6;
      } else if (i === 1) { // Yesterday dip
        cost *= 0.8;
      }
      
      trend.push({
        timestamp: time.toISOString(),
        cost: Math.round(cost * 100) / 100, // Round to 2 decimal places
        region: undefined,
        instanceType: undefined,
        team: undefined,
      });
    }
  }
  
  return trend;
}

// Helper function to generate calculated region breakdown based on instances
function generateCalculatedRegionBreakdown(instances: EC2Instance[], dailyBurnRate: number): Array<{ region: string; cost: number; percentage: number }> {
  const regionMap = new Map<string, number>();
  
  // Calculate region costs based on instance distribution
  instances.forEach(instance => {
    const region = instance.region || 'Unknown';
    const instanceDailyCost = instance.costPerHour * 24;
    regionMap.set(region, (regionMap.get(region) || 0) + instanceDailyCost);
  });
  
  // If no instances, use default distribution
  if (regionMap.size === 0) {
    regionMap.set('us-east-1', dailyBurnRate * 0.6);
    regionMap.set('eu-west-1', dailyBurnRate * 0.3);
    regionMap.set('ap-southeast-1', dailyBurnRate * 0.1);
  }
  
  const total = Array.from(regionMap.values()).reduce((sum, cost) => sum + cost, 0);
  
  return Array.from(regionMap.entries()).map(([region, cost]) => ({
    region,
    cost,
    percentage: (cost / total) * 100,
  }));
}

function generateMockCostOverview(period: TimeGranularity, instances: EC2Instance[]): CostOverview {
  const now = new Date();
  const trend: CostPoint[] = [];
  
  // Base daily cost should be around $3.05 (consistent with dashboard)
  const baseDailyCost = 3.05;
  

  
  if (period === '24h') {
    // Generate 24 hourly data points with consistent patterns
    for (let i = 23; i >= 0; i--) {
      const time = new Date(now.getTime() - i * 60 * 60 * 1000);
      const hour = time.getHours();
      
      // Base cost with consistent patterns
      let cost = baseDailyCost / 24;
      
      // Add consistent time-based patterns
      if (hour >= 9 && hour <= 17) { // Business hours
        cost *= 1.3; // 30% increase during business hours
      } else if (hour >= 22 || hour <= 6) { // Off hours
        cost *= 0.7; // 30% decrease during off hours
      }
      
      // Add specific spikes for anomalies (consistent every time)
      if (hour === 10) { // 10 AM spike
        cost *= 1.8;
      } else if (hour === 16) { // 4 PM spike
        cost *= 1.6;
      } else if (hour === 2) { // 2 AM dip
        cost *= 0.4;
      }
      
      trend.push({
        timestamp: time.toISOString(),
        cost: Math.round(cost * 100) / 100,
        region: undefined,
        instanceType: undefined,
        team: undefined,
      });
    }
  } else {
    // Generate 7 daily data points with consistent patterns
    for (let i = 6; i >= 0; i--) {
      const time = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dayOfWeek = time.getDay();
      
      // Base cost with consistent patterns
      let cost = baseDailyCost;
      
      // Add consistent day-based patterns
      if (dayOfWeek === 0 || dayOfWeek === 6) { // Weekend
        cost *= 0.7; // 30% decrease on weekends
      } else if (dayOfWeek === 2) { // Tuesday
        cost *= 1.2; // 20% increase on Tuesday
      } else if (dayOfWeek === 4) { // Thursday
        cost *= 1.1; // 10% increase on Thursday
      }
      
      // Add specific day spikes for anomalies (consistent every time)
      if (i === 3) { // 3 days ago spike
        cost *= 1.5;
      } else if (i === 1) { // Yesterday dip
        cost *= 0.8;
      }
      
      trend.push({
        timestamp: time.toISOString(),
        cost: Math.round(cost * 100) / 100,
        region: undefined,
        instanceType: undefined,
        team: undefined,
      });
    }
  }

  const totalCost = trend.reduce((sum, point) => sum + point.cost, 0);
  return computeDerivedMetrics(trend, totalCost, period, instances);
}

function generate24hTrend(): CostPoint[] {
  const now = new Date();
  const trend24h: CostPoint[] = [];
  
  // Base daily cost should be around $3.05 (consistent with dashboard)
  const baseDailyCost = 3.05;
  
  // Generate 24 hourly data points with consistent patterns
  for (let i = 23; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 60 * 60 * 1000);
    const hour = time.getHours();
    
    // Base cost with consistent patterns
    let cost = baseDailyCost / 24;
    
    // Add consistent time-based patterns
    if (hour >= 9 && hour <= 17) { // Business hours
      cost *= 1.3; // 30% increase during business hours
    } else if (hour >= 22 || hour <= 6) { // Off hours
      cost *= 0.7; // 30% decrease during off hours
    }
    
    // Add specific spikes for anomalies (consistent every time)
    if (hour === 10) { // 10 AM spike
      cost *= 1.8;
    } else if (hour === 16) { // 4 PM spike
      cost *= 1.6;
    } else if (hour === 2) { // 2 AM dip
      cost *= 0.4;
    }
    
    trend24h.push({
      timestamp: time.toISOString(),
      cost: Math.round(cost * 100) / 100,
      region: undefined,
      instanceType: undefined,
      team: undefined,
    });
  }
  
  return trend24h;
}

function generate7dTrend(): CostPoint[] {
  const now = new Date();
  const trend7d: CostPoint[] = [];
  
  // Base daily cost should be around $3.05 (consistent with dashboard)
  const baseDailyCost = 3.05;
  
  // Generate 7 daily data points with consistent patterns
  for (let i = 6; i >= 0; i--) {
    const time = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
    const dayOfWeek = time.getDay();
    
    // Base cost with consistent patterns
    let cost = baseDailyCost;
    
    // Add consistent day-based patterns
    if (dayOfWeek === 0 || dayOfWeek === 6) { // Weekend
      cost *= 0.7; // 30% decrease on weekends
    } else if (dayOfWeek === 2) { // Tuesday
      cost *= 1.2; // 20% increase on Tuesday
    } else if (dayOfWeek === 4) { // Thursday
      cost *= 1.1; // 10% increase on Thursday
    } else { // Other weekdays
      cost *= 1.0; // Normal cost
    }
    
    // Add specific day spikes for anomalies (consistent every time)
    if (i === 3) { // 3 days ago spike
      cost *= 1.5;
    } else if (i === 1) { // Yesterday dip
      cost *= 0.8;
    }
    
    trend7d.push({
      timestamp: time.toISOString(),
      cost: Math.round(cost * 100) / 100,
      region: undefined,
      instanceType: undefined,
      team: undefined,
    });
  }
  
  return trend7d;
}

function computeDerivedMetricsWithFixedBurnRate(trend: CostPoint[], totalCost: number, dailyBurnRate: number, period: TimeGranularity, instances: EC2Instance[]): CostOverview {

  // Calculate projected month end using the fixed daily burn rate
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const projectedMonthEnd = dailyBurnRate * daysInMonth;

  // Calculate period change (mock for now)
  const lastPeriodChangePct = (Math.random() - 0.5) * 20; // -10% to +10%
  const periodChangePct = (Math.random() - 0.5) * 15; // -7.5% to +7.5%
  const burnChangePct = (Math.random() - 0.5) * 25; // -12.5% to +12.5%
  const monthChangePct = (Math.random() - 0.5) * 30; // -15% to +15%

  // Detect anomalies
  const anomalies = detectAnomalies(trend, instances);

  // Calculate region breakdown
  const regionBreakdown = calculateRegionBreakdown(trend, totalCost);

  // Calculate projection metrics with proper budget calculation
  const projectedMonthlySpend = dailyBurnRate * daysInMonth;
  const monthToDateSpend = dailyBurnRate * new Date().getDate();
  
  // Set a realistic monthly budget (e.g., $100 for small infrastructure)
  const budget = 100; // Fixed monthly budget
  const variance = projectedMonthlySpend - budget;
  const variancePct = budget > 0 ? (variance / budget) * 100 : 0;
  const isOnTrack = projectedMonthlySpend <= budget;

  // Calculate top drivers using shared functions
  const periodDays = period === '24h' ? 1 : period === '7d' ? 7 : 30;
  const topRegion = getTopRegion(instances, periodDays);
  const topInstance = getTopInstance(instances, periodDays);
  const topTeam = getTopTeam(instances, periodDays);

  return {
    period,
    totalCost,
    totalCost30d: dailyBurnRate * 30, // 30-day total cost for consistency
    dailyBurnRate, // Use the fixed daily burn rate
    projectedMonthEnd,
    lastPeriodChangePct,
    periodChangePct,
    burnChangePct,
    monthChangePct,
    anomalies,
    trend,
    trend24h: generate24hTrend(),
    trend7d: generate7dTrend(),
    regionBreakdown,
    lastUpdated: new Date().toISOString(),
    // New projection fields
    projectedMonthlySpend,
    monthToDateSpend,
    budget,
    variance,
    variancePct,
    isOnTrack,
    // Top drivers
    topRegion,
    topInstance,
    topTeam,
  };
}

function computeDerivedMetrics(trend: CostPoint[], totalCost: number, period: TimeGranularity, instances: EC2Instance[]): CostOverview {
  // Calculate daily burn rate - ensure it's consistent with dashboard data
  let dailyBurnRate: number;
  if (period === '24h') {
    dailyBurnRate = totalCost; // 24h total
  } else if (period === '7d') {
    dailyBurnRate = totalCost / 7; // 7-day average
  } else {
    // Default to 7-day average if period is somehow invalid
    dailyBurnRate = totalCost / 7;
  }
  
  // Ensure minimum daily burn rate for visibility (if using mock data)
  if (dailyBurnRate < 0.01 && totalCost > 0) {
    dailyBurnRate = Math.max(0.01, totalCost / (period === '24h' ? 1 : 7));
  }

  // Calculate projected month end
  const daysInMonth = new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate();
  const projectedMonthEnd = dailyBurnRate * daysInMonth;

  // Calculate period change (mock for now)
  const lastPeriodChangePct = (Math.random() - 0.5) * 20; // -10% to +10%
  const periodChangePct = (Math.random() - 0.5) * 15; // -7.5% to +7.5%
  const burnChangePct = (Math.random() - 0.5) * 25; // -12.5% to +12.5%
  const monthChangePct = (Math.random() - 0.5) * 30; // -15% to +15%

  // Detect anomalies
  const anomalies = detectAnomalies(trend, instances);

  // Calculate region breakdown
  const regionBreakdown = calculateRegionBreakdown(trend, totalCost);

  // Calculate projection metrics
  const projectedMonthlySpend = dailyBurnRate * daysInMonth;
  const monthToDateSpend = dailyBurnRate * new Date().getDate();
  const budget = monthToDateSpend; // Use current month-to-date as budget
  const variance = projectedMonthlySpend - budget;
  const variancePct = budget > 0 ? (variance / budget) * 100 : 0;
  const isOnTrack = projectedMonthlySpend <= budget;

  // Calculate top drivers using shared functions
  const periodDays = period === '24h' ? 1 : period === '7d' ? 7 : 30;
  const topRegion = getTopRegion(instances, periodDays);
  const topInstance = getTopInstance(instances, periodDays);
  const topTeam = getTopTeam(instances, periodDays);

  return {
    period,
    totalCost,
    totalCost30d: dailyBurnRate * 30, // 30-day total cost for consistency
    dailyBurnRate,
    projectedMonthEnd,
    lastPeriodChangePct,
    periodChangePct,
    burnChangePct,
    monthChangePct,
    anomalies,
    trend,
    trend24h: generate24hTrend(),
    trend7d: generate7dTrend(),
    regionBreakdown,
    lastUpdated: new Date().toISOString(),
    // New projection fields
    projectedMonthlySpend,
    monthToDateSpend,
    budget,
    variance,
    variancePct,
    isOnTrack,
    // Top drivers
    topRegion,
    topInstance,
    topTeam,
  };
}

function detectAnomalies(trend: CostPoint[], instances: EC2Instance[]): Anomaly[] {
  const costs = trend.map(p => p.cost);
  const movingAvg = movingAverage(costs, 3);
  const stdDev = standardDeviation(costs, 3);
  
  const anomalies: Anomaly[] = [];
  
  trend.forEach((point, index) => {
    if (index < 2) return; // Skip first 2 points for moving average
    
    const zScore = Math.abs(point.cost - movingAvg[index]) / stdDev;
    
    if (zScore >= 2) {
      let severity: 'low' | 'med' | 'high';
      if (zScore >= 4) severity = 'high';
      else if (zScore >= 3) severity = 'med';
      else severity = 'low';

      // Find a driver (instance, team, or region)
      let driver: Anomaly['driver'] = { type: 'region', name: point.region || 'Unknown' };
      
      if (point.team) {
        driver = { type: 'team', name: point.team };
      } else if (instances && instances.length > 0) {
        // Find an instance that might be causing this
        const instance = instances.find(inst => 
          inst.region === point.region || 
          inst.instanceType === point.instanceType
        );
        if (instance) {
          driver = { type: 'instance', name: instance.name || instance.id, id: instance.id };
        }
      }

      anomalies.push({
        timestamp: point.timestamp,
        cost: point.cost,
        severity,
        driver,
        zScore,
      });
    }
  });

  // Return top 3 anomalies sorted by severity
  return anomalies
    .sort((a, b) => b.zScore - a.zScore)
    .slice(0, 3);
}

function movingAverage(values: number[], window: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < values.length; i++) {
    if (i < window - 1) {
      result.push(values[i]);
    } else {
      const sum = values.slice(i - window + 1, i + 1).reduce((a, b) => a + b, 0);
      result.push(sum / window);
    }
  }
  return result;
}

function standardDeviation(values: number[], window: number): number {
  if (values.length < window) return 0;
  
  const recent = values.slice(-window);
  const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
  const variance = recent.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / recent.length;
  
  return Math.sqrt(variance);
}

function calculateRegionBreakdown(trend: CostPoint[], totalCost?: number): Array<{ region: string; cost: number; percentage: number }> {
  const regionMap = new Map<string, number>();
  
  trend.forEach(point => {
    const region = point.region || 'Unknown';
    regionMap.set(region, (regionMap.get(region) || 0) + point.cost);
  });

  const trendTotal = Array.from(regionMap.values()).reduce((a, b) => a + b, 0);
  
  // If we have a target total cost (from dashboard), scale the region costs proportionally
  const scaleFactor = totalCost && trendTotal > 0 ? totalCost / trendTotal : 1;
  
  return Array.from(regionMap.entries()).map(([region, cost]) => ({
    region,
    cost: cost * scaleFactor,
    percentage: (cost / trendTotal) * 100,
  }));
} 

 