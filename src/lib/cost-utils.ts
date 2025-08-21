import { getCostByRegion, getCostByInstanceType, getDailyCostTrend } from './cost-service';
import { getInstancesWithMetrics } from './ec2-service';

export interface UnifiedCostData {
  totalCost: number;
  regionCosts: Record<string, number>;
  instanceTypeCosts: Record<string, number>;
  dailyTrends: Array<{ date: string; cost: number }>;
  costSource: 'real' | 'calculated' | 'mixed' | 'demo';
  costSourceDescription: string;
}

// Fallback demo data for costs
export const DEMO_REGION_COSTS = {
  'us-east-1': 450.25,
  'eu-west-1': 380.50,
};

export const DEMO_INSTANCE_TYPE_COSTS = {
  't3.medium': 200.00,
  't3.large': 400.00,
  't3.xlarge': 800.00,
  'm5.large': 650.75,
};

export async function getUnifiedCostData(): Promise<UnifiedCostData> {
  try {
    // Try to get real AWS costs first
    const [regionCosts, instanceTypeCosts, dailyTrends] = await Promise.all([
      getCostByRegion(),
      getCostByInstanceType(),
      getDailyCostTrend(30),
    ]);
    
    // Calculate total real cost
    const totalRealCost = Object.values(regionCosts).reduce((sum, cost) => sum + cost, 0);
    
    // Get calculated costs from running instances
    const instances = await getInstancesWithMetrics();
    const calculatedCosts = instances.reduce((total, instance) => {
      const monthlyCost = instance.costPerHour * 24 * 30;
      return total + monthlyCost;
    }, 0);

    // Determine which cost data to use based on availability and magnitude
    if (totalRealCost > 0.01) {
      // Real AWS costs are significant, use them directly
      return {
        totalCost: totalRealCost,
        regionCosts,
        instanceTypeCosts,
        dailyTrends,
        costSource: 'real',
        costSourceDescription: 'Real AWS Cost Explorer data'
      };
    } else if (totalRealCost > 0 && calculatedCosts > 0) {
      // Real AWS costs exist but are very small, use calculated costs for visibility
      // but indicate real data is available
      return {
        totalCost: calculatedCosts,
        regionCosts,
        instanceTypeCosts,
        dailyTrends,
        costSource: 'mixed',
        costSourceDescription: 'Real AWS data available (very small), showing calculated costs for visibility'
      };
    } else if (calculatedCosts > 0) {
      // Only calculated costs available
      return {
        totalCost: calculatedCosts,
        regionCosts: {},
        instanceTypeCosts: {},
        dailyTrends: [],
        costSource: 'calculated',
        costSourceDescription: 'Calculated from instance hourly rates (no real AWS cost data available)'
      };
    } else {
      // Fallback to demo data
      return {
        totalCost: 1250.75,
        regionCosts: {
          'us-east-1': 450.25,
          'us-west-2': 300.50,
          'eu-west-1': 500.00
        },
        instanceTypeCosts: {
          't3.medium': 200.00,
          't3.large': 400.00,
          'm5.large': 650.75
        },
        dailyTrends: [
          { date: '2024-01-01', cost: 35.50 },
          { date: '2024-01-02', cost: 38.75 },
          { date: '2024-01-03', cost: 42.00 },
          { date: '2024-01-04', cost: 39.25 },
          { date: '2024-01-05', cost: 41.50 },
          { date: '2024-01-06', cost: 37.75 },
          { date: '2024-01-07', cost: 40.00 }
        ],
        costSource: 'demo',
        costSourceDescription: 'Demo data (no AWS connection or instances found)'
      };
    }
  } catch {
    // If any error occurs, fall back to calculated costs or demo data
    try {
      const instances = await getInstancesWithMetrics();
      const calculatedCosts = instances.reduce((total, instance) => {
        const monthlyCost = instance.costPerHour * 24 * 30;
        return total + monthlyCost;
      }, 0);

      if (calculatedCosts > 0) {
        return {
          totalCost: calculatedCosts,
          regionCosts: {},
          instanceTypeCosts: {},
          dailyTrends: [],
          costSource: 'calculated',
          costSourceDescription: 'Calculated from instance hourly rates (AWS connection failed)'
        };
      }
    } catch {
      // Ignore fallback errors
    }

    // Final fallback to demo data
    return {
      totalCost: 1250.75,
      regionCosts: {
        'us-east-1': 450.25,
        'us-west-2': 300.50,
        'eu-west-1': 500.00
      },
      instanceTypeCosts: {
        't3.medium': 200.00,
        't3.large': 400.00,
        'm5.large': 650.75
      },
      dailyTrends: [
        { date: '2024-01-01', cost: 35.50 },
        { date: '2024-01-02', cost: 38.75 },
        { date: '2024-01-03', cost: 42.00 },
        { date: '2024-01-04', cost: 39.25 },
        { date: '2024-01-05', cost: 41.50 },
        { date: '2024-01-06', cost: 37.75 },
        { date: '2024-01-07', cost: 40.00 }
      ],
      costSource: 'demo',
      costSourceDescription: 'Demo data (error occurred while fetching costs)'
    };
  }
}

// Get cost source description for UI
export function getCostSourceDescription(costSource: 'real' | 'calculated' | 'mixed' | 'demo'): string {
  switch (costSource) {
    case 'real':
      return 'Real AWS Cost Explorer data';
    case 'calculated':
      return 'Calculated from instance hourly rates (no real AWS cost data available)';
    case 'mixed':
      return 'Real AWS data available (very small), showing calculated costs for visibility';
    case 'demo':
      return 'Demo data (no AWS connection or instances found)';
    default:
      return 'Unknown cost source';
  }
} 