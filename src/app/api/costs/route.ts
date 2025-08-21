import { NextRequest, NextResponse } from 'next/server';
import { getUnifiedCostData, getCostSourceDescription } from '../../../lib/cost-utils';
import { getInstancesWithMetrics } from '../../../lib/ec2-service';
import { validateAWSCredentials } from '../../../lib/aws-config';
import { mockEC2Instances } from '../../../data/mockData';

export async function GET() {
  try {
    // Validate AWS credentials
    const isValid = await validateAWSCredentials();
    if (!isValid) {
      return NextResponse.json(
        { error: 'AWS credentials not configured or invalid' },
        { status: 401 }
      );
    }

    // Get unified cost data
    const unifiedCostData = await getUnifiedCostData();

    // Transform data for the frontend
    const regionData = Object.entries(unifiedCostData.regionCosts).map(([name, value], index) => ({
      name,
      value,
      color: ['#0088FE', '#00C49F', '#FFBB28', '#FF8042'][index % 4]
    }));

    const instanceTypeData = Object.entries(unifiedCostData.instanceTypeCosts).map(([name, value], index) => ({
      name,
      value,
      color: ['#38a169', '#3182ce', '#d69e2e', '#e53e3e'][index % 4]
    }));

    const dailyTrend = unifiedCostData.dailyTrends;

    const totals = {
      regionCost: Object.values(unifiedCostData.regionCosts).reduce((sum, cost) => sum + cost, 0),
      instanceTypeCost: Object.values(unifiedCostData.instanceTypeCosts).reduce((sum, cost) => sum + cost, 0),
    };

    return NextResponse.json({
      success: true,
      data: {
        regionData,
        instanceTypeData,
        dailyTrend,
        totals,
        costSource: unifiedCostData.costSource,
        costSourceDescription: getCostSourceDescription(unifiedCostData.costSource),
      },
    });

  } catch (error) {
    console.error('Error fetching cost data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch cost data' },
      { status: 500 }
    );
  }
} 