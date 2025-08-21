import { NextRequest, NextResponse } from 'next/server';
import { getInstancesWithMetrics } from '../../../lib/ec2-service';
import { getTimelineData } from '../../../lib/timeline-service';
import { validateAWSCredentials } from '../../../lib/aws-config';
import { mockEC2Instances } from '../../../data/mockData';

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
    const days = parseInt(searchParams.get('days') || '7');

    let instances;

    try {
      // Try to fetch real instances
      instances = await getInstancesWithMetrics();
    } catch (error) {
      console.log('Failed to fetch real instances, using mock data:', error);
      // Fallback to mock data if AWS permissions are insufficient
      instances = mockEC2Instances;
    }

    // Get timeline data
    const timelineData = await getTimelineData(instances, days);

    return NextResponse.json({
      success: true,
      data: timelineData,
      source: instances === mockEC2Instances ? 'mock' : 'aws',
    });

  } catch (error) {
    console.error('Error fetching timeline data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch timeline data' },
      { status: 500 }
    );
  }
} 