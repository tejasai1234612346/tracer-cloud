import React from 'react'
import { render, screen } from '../../test-utils'
import CostTrend from '../../../components/charts/CostTrend'
import { TimeGranularity } from '../../../hooks/useCostOverview'

const mockProps = {
  trend24h: [
    { timestamp: '2024-01-15T10:00:00Z', cost: 5.0, region: 'us-east-1', instanceType: 't3.micro', team: 'research' },
    { timestamp: '2024-01-15T11:00:00Z', cost: 6.2, region: 'us-east-1', instanceType: 't3.micro', team: 'research' }
  ],
  trend7d: [
    { timestamp: '2024-01-09T00:00:00Z', cost: 120.0, region: 'us-east-1', instanceType: 't3.micro', team: 'research' },
    { timestamp: '2024-01-10T00:00:00Z', cost: 135.5, region: 'us-east-1', instanceType: 't3.micro', team: 'research' }
  ],
  anomalies: [
    { timestamp: '2024-01-15T10:00:00Z', cost: 5.0, severity: 'high' as const, driver: { type: 'region' as const, name: 'us-east-1' }, zScore: 2.5 }
  ],
  period: '7d' as TimeGranularity,
  onPeriodChange: jest.fn(),
  onRefresh: jest.fn()
}

describe('CostTrend Component', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('renders without crashing', () => {
    render(<CostTrend {...mockProps} />)
    expect(screen.getByText('Cost Trend Analysis')).toBeInTheDocument()
  })

  it('displays the correct title and description', () => {
    render(<CostTrend {...mockProps} />)
    expect(screen.getByText('Cost Trend Analysis')).toBeInTheDocument()
    expect(screen.getByText('Daily cost patterns with highlighted anomalies')).toBeInTheDocument()
  })

  it('renders period toggle buttons', () => {
    render(<CostTrend {...mockProps} />)
    expect(screen.getByText('24h')).toBeInTheDocument()
    expect(screen.getByText('7d')).toBeInTheDocument()
  })

  it('shows anomaly count badge when anomalies exist', () => {
    render(<CostTrend {...mockProps} />)
    expect(screen.getByText('Anomalies: 1')).toBeInTheDocument()
  })

  it('does not show anomaly badge when no anomalies', () => {
    const propsWithoutAnomalies = { ...mockProps, anomalies: [] }
    render(<CostTrend {...propsWithoutAnomalies} />)
    expect(screen.queryByText(/Anomalies:/)).not.toBeInTheDocument()
  })

  it('calls onPeriodChange when period buttons are clicked', () => {
    render(<CostTrend {...mockProps} />)
    
    const button24h = screen.getByText('24h')
    button24h.click()
    expect(mockProps.onPeriodChange).toHaveBeenCalledWith('24h')
  })

  it('calls onRefresh when refresh button is clicked', () => {
    render(<CostTrend {...mockProps} />)
    
    const refreshButton = screen.getByLabelText('Refresh')
    refreshButton.click()
    expect(mockProps.onRefresh).toHaveBeenCalled()
  })

  it('handles empty trend data gracefully', () => {
    const emptyProps = {
      ...mockProps,
      trend24h: [],
      trend7d: []
    }
    
    render(<CostTrend {...emptyProps} />)
    expect(screen.getByText('Cost Trend Analysis')).toBeInTheDocument()
  })

  it('displays download CSV button', () => {
    render(<CostTrend {...mockProps} />)
    expect(screen.getByLabelText('Download CSV')).toBeInTheDocument()
  })
}) 