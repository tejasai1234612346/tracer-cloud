import { formatUsd, formatTimestamp, formatChartValue } from '../../lib/utils/formatting'

describe('formatting utilities', () => {
  describe('formatUsd', () => {
    it('should format positive numbers correctly', () => {
      expect(formatUsd(0)).toBe('$0.00')
      expect(formatUsd(1.23)).toBe('$1.23')
      expect(formatUsd(100)).toBe('$100.00')
      expect(formatUsd(1234.56)).toBe('$1234.56')
    })

    it('should format negative numbers correctly', () => {
      expect(formatUsd(-1.23)).toBe('$0.01')
      expect(formatUsd(-100)).toBe('$0.01')
    })

    it('should handle very small numbers', () => {
      expect(formatUsd(0.001)).toBe('$0.01')
      expect(formatUsd(0.01)).toBe('$0.01')
    })

    it('should handle very large numbers', () => {
      expect(formatUsd(1000000)).toBe('$1000000.00')
    })
  })

  describe('formatTimestamp', () => {
    const mockDate = new Date('2024-01-15T10:30:00Z')

    it('should format 24h timestamps correctly', () => {
      const result = formatTimestamp(mockDate.toISOString(), '24h')
      expect(result).toMatch(/^\d{2}:\d{2}$/) // Should be HH:MM format
    })

    it('should format 7d timestamps correctly', () => {
      const result = formatTimestamp(mockDate.toISOString(), '7d')
      expect(result).toMatch(/^[A-Za-z]{3} \d{1,2}$/) // Should be "MMM d" format
    })

    it('should handle invalid dates gracefully', () => {
      expect(() => formatTimestamp('invalid-date', '24h')).not.toThrow()
    })
  })

  describe('formatChartValue', () => {
    it('should format numbers correctly', () => {
      expect(formatChartValue(0)).toBe('$0')
      expect(formatChartValue(1.23)).toBe('$1.23')
      expect(formatChartValue(100)).toBe('$100.00')
    })

    it('should handle very small numbers', () => {
      expect(formatChartValue(0.001)).toBe('$0.01')
      expect(formatChartValue(0.01)).toBe('$0.01')
    })
  })
}) 