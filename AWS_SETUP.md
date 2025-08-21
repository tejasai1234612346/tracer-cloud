# AWS Backend Integration Setup Guide

## 🚀 **Complete Backend & AWS Integration**

Tracer observability platform is now ready to connect to AWS! Here's how to set it up:

## **Step 1: AWS IAM Setup**

### **Create IAM User for Tracer**
1. Go to AWS IAM Console
2. Create a new IAM user named `tracer-observability`
3. Attach the following policies:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ec2:DescribeInstances",
        "ec2:DescribeInstanceStatus",
        "ec2:DescribeTags",
        "cloudwatch:GetMetricStatistics",
        "cloudwatch:ListMetrics",
        "ce:GetCostAndUsage",
        "ce:GetDimensionValues",
        "sts:GetCallerIdentity"
      ],
      "Resource": "*"
    }
  ]
}
```

### **Alternative: Use AWS CLI Profile**
If you have AWS CLI configured:
```bash
aws configure list-profiles
# Use an existing profile or create a new one
```

## **Step 2: Environment Configuration**

Create a `.env.local` file in your project root:

```bash
# AWS Configuration
AWS_ACCESS_KEY_ID=your_access_key_here
AWS_SECRET_ACCESS_KEY=your_secret_key_here

# The application will automatically fetch data from both us-east-1 and eu-west-1 regions
# You can optionally set a default region for services that require one:
AWS_REGION=us-east-1

# Optional: AWS Session Token (if using temporary credentials)
# AWS_SESSION_TOKEN=your_session_token_here

# Optional: AWS Profile (if using AWS CLI profiles)
# AWS_PROFILE=default
```

## **Step 3: Supported Regions**

The application now supports the following regions:
- `us-east-1` (US East - N. Virginia)
- `eu-west-1` (EU West - Ireland)

Data will be automatically fetched from both regions and aggregated in the UI.

## **Step 4: Test AWS Connection**

Run the development server:
```bash
npm run dev
```

Visit: `http://localhost:3000/api/dashboard`

You should see real AWS data from both regions or an error message if credentials are invalid.

## **Step 5: Frontend Integration**

The frontend components are already set up to use real AWS data:

### **✅ API Endpoints Created:**
- `/api/dashboard` - Dashboard summary and waste analysis (multi-region)
- `/api/instances` - EC2 instances with metrics (multi-region)
- `/api/costs` - Cost attribution and trends (multi-region)
- `/api/timeline` - Utilization timeline data (multi-region)

### **✅ Frontend Services:**
- `src/lib/api-service.ts` - API client for frontend
- All components ready to use real data from multiple regions

## **Step 6: Verify Multi-Region Data**

1. Check the Instances page to see instances from both regions
2. View the Cost Attribution page to see costs broken down by region
3. Monitor the Dashboard for aggregated metrics across regions

## **Step 7: Troubleshooting**

If you don't see data from both regions:
1. Verify your IAM permissions allow access to both regions
2. Check the AWS CloudWatch metrics are available in both regions
3. Ensure your AWS credentials are valid
4. Check the browser console and server logs for any errors

For support or questions, please open an issue in the repository. 