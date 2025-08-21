import { NextResponse } from 'next/server';
import { getInstancesWithMetrics } from '../../../lib/ec2-service';
import { validateAWSCredentials } from '../../../lib/aws-config';
import { getUnifiedCostData, getCostSourceDescription } from '../../../lib/cost-utils';
import { mockEC2Instances } from '../../../data/mockData';
import { calculatePotentialSavings } from '../../../lib/utils/sharedCalculations';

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

    let instances;

    try {
      // Try to fetch real instances
      instances = await getInstancesWithMetrics();
    } catch (error) {
      console.log('Failed to fetch real instances, using mock data:', error);
      // Fallback to mock data if AWS permissions are insufficient
      instances = mockEC2Instances;
    }

    // Get unified cost data
    const unifiedCostData = await getUnifiedCostData();

    // Create dashboard cost data
    const costData = {
      totalCost: unifiedCostData.totalCost,
      regionCosts: unifiedCostData.regionCosts,
      instanceTypeCosts: unifiedCostData.instanceTypeCosts,
      dailyTrends: unifiedCostData.dailyTrends,
    };

    // Update summary with actual instance counts and unified cost data
    const runningInstances = instances.filter(instance => instance.state === 'running').length;
    const totalInstances = instances.length;

    // Calculate potential savings using shared calculation for consistency
    const potentialSavings = calculatePotentialSavings(instances);

    const updatedSummary = {
      totalInstances,
      runningInstances,
      totalCost: unifiedCostData.totalCost,
      projectedMonthlyCost: unifiedCostData.totalCost,
      dailyBurnRate: unifiedCostData.totalCost / 30,
      totalWaste: unifiedCostData.totalCost * 0.15, // 15% waste estimate
      potentialSavings: potentialSavings, // Use shared calculation
      costSource: unifiedCostData.costSource,
      costSourceDescription: getCostSourceDescription(unifiedCostData.costSource),
    };

    // Calculate waste analysis
    const wasteAnalysis = {
      lowUtilization: instances.filter(instance => 
        (instance.cpuUtilization || 0) < 20 && instance.state === 'running'
      ).length,
      idleInstances: instances.filter(instance => 
        (instance.cpuUtilization || 0) < 5 && instance.state === 'running'
      ).length,
      oversizedInstances: instances.filter(instance => 
        (instance.cpuUtilization || 0) < 30 && (instance.memoryUtilization || 0) < 30 && instance.state === 'running'
      ).length,
    };

    return NextResponse.json({
      success: true,
      data: {
        summary: updatedSummary,
        wasteAnalysis,
        recentInstances: instances.slice(0, 5), // Top 5 instances for quick view
        costData: costData,
      },
      source: instances === mockEC2Instances ? 'mock' : 'aws',
    });

  } catch (error) {
    console.error('Error fetching dashboard data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch dashboard data' },
      { status: 500 }
    );
  }
} 