import React, { ReactElement } from 'react'
import { render, RenderOptions } from '@testing-library/react'
import { ChakraProvider } from '@chakra-ui/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { theme } from '../theme'

// Mock data for testing
export const mockEC2Instance = {
  id: 'i-1234567890abcdef0',
  name: 'test-instance',
  instanceType: 't3.micro',
  state: 'running' as const,
  region: 'us-east-1',
  availabilityZone: 'us-east-1a',
  launchTime: new Date('2024-01-01T00:00:00Z'),
  team: 'research-team',
  costPerHour: 0.0104,
  cpuUtilization: 0.25,
  memoryUtilization: 0.4,
  uptime: 168,
  wasteScore: 45,
  tags: {
    Name: 'test-instance',
    Team: 'research-team',
    Project: 'genomics-analysis'
  }
}

export const mockCostOverview = {
  totalCost: 150.50,
  totalCost30d: 150.50,
  dailyBurnRate: 5.02,
  projectedMonthEnd: 155.62,
  projectedMonthlySpend: 155.62,
  periodChangePct: 12.5,
  burnChangePct: -5.2,
  monthChangePct: 8.1,
  budget: 200,
  variance: -44.38,
  variancePct: -22.2,
  isOnTrack: true,
  trend: [],
  trend24h: [],
  trend7d: [],
  regionBreakdown: [
    { region: 'us-east-1', cost: 100.50, percentage: 66.8 },
    { region: 'eu-west-1', cost: 50.00, percentage: 33.2 }
  ],
  anomalies: [],
  topRegion: { region: 'us-east-1', cost: 100.50 },
  topInstance: { id: 'i-1234567890abcdef0', cost: 25.00 },
  topTeam: { team: 'research-team', cost: 75.00 },
  lastUpdated: new Date().toISOString()
}

export const mockInstancesResponse = {
  data: [mockEC2Instance],
  total: 1,
  source: 'mock'
}

// Custom render function with providers
const AllTheProviders = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  })

  return (
    <QueryClientProvider client={queryClient}>
      <ChakraProvider theme={theme}>
        {children}
      </ChakraProvider>
    </QueryClientProvider>
  )
}

const customRender = (
  ui: ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>,
) => render(ui, { wrapper: AllTheProviders, ...options })

// Re-export everything
export * from '@testing-library/react'

// Override render method
export { customRender as render }

// Mock IntersectionObserver
export const mockIntersectionObserver = () => {
  const mockIntersectionObserver = jest.fn()
  mockIntersectionObserver.mockReturnValue({
    observe: () => null,
    unobserve: () => null,
    disconnect: () => null,
  })
  window.IntersectionObserver = mockIntersectionObserver
}

// Mock ResizeObserver
export const mockResizeObserver = () => {
  global.ResizeObserver = jest.fn().mockImplementation(() => ({
    observe: jest.fn(),
    unobserve: jest.fn(),
    disconnect: jest.fn(),
  }))
}

// Mock window.URL.createObjectURL
export const mockCreateObjectURL = () => {
  Object.defineProperty(window.URL, 'createObjectURL', {
    writable: true,
    value: jest.fn(() => 'mock-url'),
  })
}

// Mock window.URL.revokeObjectURL
export const mockRevokeObjectURL = () => {
  Object.defineProperty(window.URL, 'revokeObjectURL', {
    writable: true,
    value: jest.fn(),
  })
} 