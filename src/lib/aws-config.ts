import { EC2Client } from '@aws-sdk/client-ec2';
import { CloudWatchClient } from '@aws-sdk/client-cloudwatch';
import { CostExplorerClient } from '@aws-sdk/client-cost-explorer';
import { STSClient, GetCallerIdentityCommand } from '@aws-sdk/client-sts';

// AWS Regions
export const AWS_REGIONS = ['us-east-1', 'eu-west-1'] as const;
export type AWSRegion = typeof AWS_REGIONS[number];

// AWS Configuration
const getAwsConfig = (region: string) => ({
  region,
  credentials: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  },
});

// Initialize AWS clients for each region
export const ec2Clients: Record<AWSRegion, EC2Client> = {
  'us-east-1': new EC2Client(getAwsConfig('us-east-1')),
  'eu-west-1': new EC2Client(getAwsConfig('eu-west-1'))
};

export const cloudWatchClients: Record<AWSRegion, CloudWatchClient> = {
  'us-east-1': new CloudWatchClient(getAwsConfig('us-east-1')),
  'eu-west-1': new CloudWatchClient(getAwsConfig('eu-west-1'))
};

// Cost Explorer is global, so we only need one client
export const costExplorerClient = new CostExplorerClient(getAwsConfig('us-east-1'));

// STS is global, so we only need one client
export const stsClient = new STSClient(getAwsConfig('us-east-1'));

// Validate AWS credentials
export async function validateAWSCredentials(): Promise<boolean> {
  try {
    const command = new GetCallerIdentityCommand({});
    const response = await stsClient.send(command);
    return !!response.Account;
  } catch (error) {
    console.error('AWS credential validation failed:', error);
    return false;
  }
}

// Get current AWS account ID
export async function getCurrentAccountId(): Promise<string | null> {
  try {
    const command = new GetCallerIdentityCommand({});
    const response = await stsClient.send(command);
    return response.Account || null;
  } catch (error) {
    console.error('Failed to get AWS account ID:', error);
    return null;
  }
} 