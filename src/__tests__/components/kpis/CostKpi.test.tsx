import React from 'react'
import { render, screen } from '../../test-utils'
import CostKpi from '../../../components/kpis/CostKpi'

const mockProps = {
  label: 'Total Cost',
  value: 150.50,
  deltaPct: 12.5,
  deltaLabel: 'vs previous period',
  intent: 'neutral' as const,
  badge: '30d'
}

describe('CostKpi Component', () => {
  it('renders without crashing', () => {
    render(<CostKpi {...mockProps} />)
    expect(screen.getByText('Total Cost')).toBeInTheDocument()
  })

  it('displays the correct label', () => {
    render(<CostKpi {...mockProps} />)
    expect(screen.getByText('Total Cost')).toBeInTheDocument()
  })

  it('displays the correct value', () => {
    render(<CostKpi {...mockProps} />)
    expect(screen.getByText('$150.50')).toBeInTheDocument()
  })

  it('displays the change percentage', () => {
    render(<CostKpi {...mockProps} />)
    expect(screen.getByText('12.5% vs previous period')).toBeInTheDocument()
  })

  it('displays the badge', () => {
    render(<CostKpi {...mockProps} />)
    expect(screen.getByText('30d')).toBeInTheDocument()
  })

  it('handles negative change correctly', () => {
    const negativeProps = { ...mockProps, deltaPct: -5.2 }
    render(<CostKpi {...negativeProps} />)
    expect(screen.getByText('5.2% vs previous period')).toBeInTheDocument()
  })

  it('handles zero change correctly', () => {
    const zeroProps = { ...mockProps, deltaPct: 0 }
    render(<CostKpi {...zeroProps} />)
    expect(screen.getByText('0.0% vs previous period')).toBeInTheDocument()
  })

  it('handles good intent correctly', () => {
    const goodProps = { ...mockProps, intent: 'good' as const }
    render(<CostKpi {...goodProps} />)
    expect(screen.getByText('12.5% vs previous period')).toBeInTheDocument()
  })
}) 