import { NextRequest, NextResponse } from 'next/server';
import { getInstancesWithMetrics } from '../../../lib/ec2-service';
import { validateAWSCredentials } from '../../../lib/aws-config';
import { mockEC2Instances } from '../../../data/mockData';
import { EC2Instance } from '../../../types';

export async function GET(request: NextRequest) {
  try {
    // Validate AWS credentials
    const isValid = await validateAWSCredentials();
    if (!isValid) {
      return NextResponse.json(
        { error: 'AWS credentials not configured or invalid' },
        { status: 401 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const region = searchParams.get('region');
    const instanceType = searchParams.get('instanceType');
    const team = searchParams.get('team');
    const state = searchParams.get('state');

    let instances: EC2Instance[];

    try {
      // Try to fetch real instances
      instances = await getInstancesWithMetrics();
    } catch (error) {
      console.log('Failed to fetch real instances, using mock data:', error);
      // Fallback to mock data if AWS permissions are insufficient
      instances = mockEC2Instances;
    }

    // Apply filters
    let filteredInstances = instances;

    if (region) {
      filteredInstances = filteredInstances.filter((instance: EC2Instance) => 
        instance.region.toLowerCase().includes(region.toLowerCase())
      );
    }

    if (instanceType) {
      filteredInstances = filteredInstances.filter((instance: EC2Instance) => 
        instance.instanceType.toLowerCase().includes(instanceType.toLowerCase())
      );
    }

    if (team) {
      filteredInstances = filteredInstances.filter((instance: EC2Instance) => 
        instance.team?.toLowerCase().includes(team.toLowerCase())
      );
    }

    if (state) {
      filteredInstances = filteredInstances.filter((instance: EC2Instance) => 
        instance.state === state
      );
    }

    return NextResponse.json({
      success: true,
      data: filteredInstances,
      total: filteredInstances.length,
      source: instances === mockEC2Instances ? 'mock' : 'aws',
    });

  } catch (error) {
    console.error('Error fetching instances:', error);
    return NextResponse.json(
      { error: 'Failed to fetch instances' },
      { status: 500 }
    );
  }
} 