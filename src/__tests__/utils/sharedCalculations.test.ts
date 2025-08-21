import { calculatePotentialSavings, calculateRegionBreakdownFromInstances } from '../../lib/utils/sharedCalculations'
import { mockEC2Instance } from '../test-utils'

describe('shared calculations utilities', () => {
  describe('calculatePotentialSavings', () => {
    it('should calculate savings for underutilized instances', () => {
      const instances = [
        { ...mockEC2Instance, wasteScore: 80, costPerHour: 0.1 },
        { ...mockEC2Instance, id: 'i-2', wasteScore: 60, costPerHour: 0.05 },
        { ...mockEC2Instance, id: 'i-3', wasteScore: 20, costPerHour: 0.02 }
      ]

      const savings = calculatePotentialSavings(instances)
      expect(savings).toBeGreaterThan(0)
    })

    it('should return 0 for well-utilized instances', () => {
      const instances = [
        { ...mockEC2Instance, wasteScore: 10, costPerHour: 0.01 },
        { ...mockEC2Instance, id: 'i-2', wasteScore: 15, costPerHour: 0.01 }
      ]

      const savings = calculatePotentialSavings(instances)
      expect(savings).toBe(0)
    })

    it('should handle empty instances array', () => {
      const savings = calculatePotentialSavings([])
      expect(savings).toBe(0)
    })

    it('should handle instances without waste scores', () => {
      const instances = [
        { ...mockEC2Instance, wasteScore: undefined },
        { ...mockEC2Instance, id: 'i-2', wasteScore: undefined }
      ]

      const savings = calculatePotentialSavings(instances)
      expect(savings).toBe(0)
    })
  })

  describe('calculateRegionBreakdownFromInstances', () => {
    it('should calculate region breakdown correctly', () => {
      const instances = [
        { ...mockEC2Instance, region: 'us-east-1', costPerHour: 0.1 },
        { ...mockEC2Instance, id: 'i-2', region: 'us-east-1', costPerHour: 0.05 },
        { ...mockEC2Instance, id: 'i-3', region: 'eu-west-1', costPerHour: 0.02 }
      ]

      const breakdown = calculateRegionBreakdownFromInstances(instances, 30)
      expect(breakdown).toHaveLength(2)
      
      const usEast1 = breakdown.find(r => r.region === 'us-east-1')
      const euWest1 = breakdown.find(r => r.region === 'eu-west-1')
      
      expect(usEast1).toBeDefined()
      expect(euWest1).toBeDefined()
      expect(usEast1!.cost).toBeGreaterThan(euWest1!.cost)
    })

    it('should handle instances without cost data', () => {
      const instances = [
        { ...mockEC2Instance, costPerHour: 0 },
        { ...mockEC2Instance, id: 'i-2', costPerHour: 0.01 }
      ]

      const breakdown = calculateRegionBreakdownFromInstances(instances, 30)
      expect(breakdown).toHaveLength(1)
      expect(breakdown[0].cost).toBeGreaterThanOrEqual(0)
    })

    it('should handle empty instances array', () => {
      const breakdown = calculateRegionBreakdownFromInstances([], 30)
      expect(breakdown).toHaveLength(0)
    })

    it('should calculate costs for specified number of days', () => {
      const instances = [
        { ...mockEC2Instance, costPerHour: 0.1 }
      ]

      const breakdown30 = calculateRegionBreakdownFromInstances(instances, 30)
      const breakdown7 = calculateRegionBreakdownFromInstances(instances, 7)
      
      expect(breakdown30[0].cost).toBe(breakdown7[0].cost * 30 / 7)
    })
  })
}) 