# Cloud Cost Monitor - Cloud Observability Platform

Hey there! 👋 This is a production-ready Next.js application that helps you keep an eye on your AWS cloud costs and optimize your infrastructure. Think of it as your personal cloud cost detective! 🕵️‍♂️

## ✨ What This Does

- **Real-time AWS Monitoring**: Connects directly to your EC2, CloudWatch, and Cost Explorer to give you live insights
- **Smart Cost Optimization**: Identifies wasted resources and suggests ways to save money
- **Beautiful Dashboards**: Clean, intuitive interface showing KPIs, cost trends, and resource usage
- **Instance Intelligence**: Deep dive into your EC2 instances with waste scoring and optimization tips
- **Cost Breakdown**: See exactly where your money is going by region, team, and instance type
- **Historical Analysis**: Track how your costs and usage change over time
- **Mobile Friendly**: Works great on all devices with a responsive design

## 🏗️ How It's Built

```
src/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes for AWS integration
│   ├── costs/             # Costs page
│   ├── instances/         # Instances page
│   ├── timeline/          # Timeline page
│   ├── globals.css        # Global styles
│   ├── layout.tsx         # Root layout with providers
│   └── page.tsx           # Home dashboard page
├── components/             # React components
│   ├── common/            # Shared components (Navigation, etc.)
│   ├── dashboard/         # Dashboard-specific components
│   ├── instances/         # Instance management components
│   ├── costs/             # Cost analysis components
│   ├── timeline/          # Timeline visualization components
│   ├── Providers.tsx      # React Query + Chakra UI providers
│   └── ErrorBoundary.tsx  # Error handling component
├── hooks/                  # Custom React Query hooks
├── lib/                    # Core business logic and services
│   ├── api-service.ts      # API client and data fetching
│   ├── aws-config.ts      # AWS SDK configuration
│   ├── cost-service.ts     # AWS Cost Explorer integration
│   ├── cost-utils.ts      # Unified cost data management
│   ├── ec2-service.ts      # EC2 and CloudWatch integration
│   ├── timeline-service.ts # Timeline data processing
│   ├── react-query-config.ts # React Query configuration
│   └── security.ts         # Security utilities
├── types/                  # TypeScript type definitions
├── utils/                  # Utility functions
├── data/                   # Mock data for development
└── __tests__/              # 🧪 Our comprehensive test suite!
    ├── components/         # Component tests
    ├── utils/              # Utility function tests
    └── test-utils.tsx      # Test helpers and mock data
```

## 🛠️ Tech Stack

- **Frontend**: Next.js 15, React 18, TypeScript
- **UI Framework**: Chakra UI v2 (beautiful, accessible components)
- **State Management**: React Query (TanStack Query) for efficient data fetching
- **Charts**: Recharts for beautiful data visualizations
- **Icons**: Lucide React for crisp, modern icons
- **AWS SDK**: AWS SDK v3 for JavaScript
- **Styling**: CSS-in-JS with Chakra UI

## 📋 What You Need

- **Node.js 18+** (we're using the latest features!)
- **AWS Account** with appropriate IAM permissions
- **AWS credentials** configured locally

## 🚀 Let's Get Started!

### 1. Clone and Install

```bash
git clone <repository-url>
cd tracer-observability
npm install
```

### 2. Set Up AWS

Create a `.env.local` file with your AWS credentials:

```env
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key
AWS_REGION=us-east-1
```

### 3. IAM Permissions

Make sure your AWS user/role can do these things:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ec2:DescribeInstances",
        "ec2:DescribeTags",
        "cloudwatch:GetMetricStatistics",
        "ce:GetCostAndUsage",
        "ce:GetDimensionValues",
        "sts:GetCallerIdentity"
      ],
      "Resource": "*"
    }
  ]
}
```

### 4. Start Local Development 🚀

```bash
# Start the development server
npm run dev

# The app will be available at:
# http://localhost:3000
```

**What happens next:**
- Your Next.js app will start up
- You'll see build progress in the terminal
- Once it says "Ready", open your browser
- Navigate to `http://localhost:3000`
- Start exploring your cloud cost dashboard!

### 5. Available Scripts

```bash
# Development
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run lint         # Run ESLint

# Testing
npm test             # Run all tests
npm run test:watch   # Run tests in watch mode
npm run test:coverage # Run tests with coverage report
```

## 🏭 Production Build

When you're ready to deploy:

```bash
npm run build
npm start
```

## 🧪 Testing - We've Got You Covered! 

We've set up a comprehensive testing suite to make sure everything works perfectly:

```bash
# Run all tests
npm test

# Run tests with coverage report
npm run test:coverage

# Run tests in watch mode (great for development)
npm run test:watch
```

### What We're Testing

- **Utility Functions**: All our helper functions are thoroughly tested
- **Components**: Key UI components are tested for proper rendering and behavior
- **Mock Data**: Comprehensive test data to ensure reliable testing
- **Integration**: Tests work with our Chakra UI and React Query setup

### Test Structure

```
src/__tests__/
├── components/             # Component tests
│   ├── charts/            # Chart component tests
│   ├── kpis/              # KPI component tests
│   └── instances/         # Instance component tests
├── utils/                  # Utility function tests
│   ├── formatting.test.ts # Formatting utilities
│   └── sharedCalculations.test.ts # Business logic
├── test-utils.tsx         # Test helpers and mock data
└── jest.d.ts              # TypeScript support for Jest
```

## 📚 How Components Work

### Component Organization

We've organized components by what they do:

- **Common**: Stuff that gets used everywhere (Navigation, etc.)
- **Dashboard**: Home dashboard and overview components
- **Instances**: EC2 instance management and analysis
- **Costs**: Cost attribution and analysis components
- **Timeline**: Historical data visualization components

### Component Standards

- Use `'use client'` directive for interactive components
- Implement proper error boundaries and loading states
- Follow Chakra UI design patterns
- Use TypeScript interfaces for all props and data
- Implement responsive design for mobile and desktop

## 🔧 Development Standards

### Code Quality

- **TypeScript**: Strict type checking (no surprises!)
- **ESLint**: Code linting and formatting
- **Prettier**: Consistent code formatting
- **Error Handling**: Comprehensive error boundaries and fallbacks

### Performance

- **React Query**: Efficient data fetching and caching
- **Code Splitting**: Automatic route-based code splitting
- **Image Optimization**: Next.js built-in image optimization
- **Bundle Analysis**: Regular bundle size monitoring

### Security

- **Input Validation**: All API inputs validated
- **Data Sanitization**: Output data sanitized
- **Rate Limiting**: API rate limiting implemented
- **CORS**: Proper CORS configuration

## 📊 How Data Flows

1. **AWS Integration**: Our services connect to AWS APIs
2. **Data Processing**: Raw data gets transformed and enriched
3. **Caching**: React Query manages data caching efficiently
4. **UI Rendering**: Components display the processed data
5. **User Interaction**: Actions trigger smart data refetching

## 📝 API Endpoints

### What We Expose

- `GET /api/instances` - Get your EC2 instance data
- `GET /api/costs` - Get cost analysis data
- `GET /api/dashboard` - Get dashboard summary data
- `GET /api/timeline` - Get timeline utilization data

### Response Format

All our APIs return data in this consistent format:

```typescript
{
  success: boolean;
  data: T;
  source: 'aws' | 'mock';
  error?: string;
}
```

## 🚨 Error Handling

We've got your back when things go wrong:

- **Network Errors**: Gracefully fall back to mock data
- **AWS Errors**: User-friendly error messages
- **Validation Errors**: Input validation with helpful feedback
- **Boundary Errors**: React Error Boundary for component crashes

## 🔄 State Management

- **Server State**: React Query for API data
- **Client State**: React useState for UI state
- **Global State**: Context providers for theme and configuration
- **Form State**: Controlled components with validation

## 📱 Responsive Design

- **Mobile First**: Mobile-optimized layouts
- **Breakpoints**: Consistent breakpoint system
- **Touch Friendly**: Touch-optimized interactions
- **Accessibility**: WCAG 2.1 AA compliance

## 🎨 Design System

- **Color Palette**: Consistent color scheme
- **Typography**: Hierarchical text system
- **Spacing**: 8px grid system
- **Components**: Reusable UI components
- **Icons**: Lucide React icon library

## 🔍 Monitoring and Debugging

- **React Query DevTools**: Development query inspection
- **Error Logging**: Comprehensive error tracking
- **Performance Monitoring**: Bundle and runtime analysis
- **AWS Debugging**: Detailed AWS API logging

## 🤝 Contributing

We'd love your help! Here's how:

1. Follow the established code structure
2. Use TypeScript for all new code
3. Implement proper error handling
4. Add comprehensive documentation
5. Follow the component organization pattern
6. **Test thoroughly** - we've got a great testing setup!
7. Make sure all tests pass before submitting


## 🔮 What's Coming Next

- [ ] Multi-cloud support (GCP, Azure)
- [ ] Advanced cost forecasting
- [ ] Automated optimization recommendations
- [ ] Team collaboration features
- [ ] Advanced alerting system
- [ ] Cost allocation tagging
- [ ] Reserved instance management
- [ ] Spot instance optimization

---

**Happy cloud cost monitoring! ☁️💰**
