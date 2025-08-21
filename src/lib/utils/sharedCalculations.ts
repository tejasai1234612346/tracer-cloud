import { EC2Instance } from '../../types';

// Shared calculation for potential savings - consistent with instances page AI insights
export function calculatePotentialSavings(instances: EC2Instance[]): number {
  return instances.reduce((total, instance) => {
    const cpuUtil = (instance.cpuUtilization || 0) * 100;
    const monthlyCost = instance.costPerHour * 24 * 30;
    const wasteScore = instance.wasteScore || 0;
    
    let savings = 0;
    
    // Use same logic as instances page generateAIInsights
    if (wasteScore >= 80) {
      if (monthlyCost > 100) {
        savings = monthlyCost * 0.9; // Immediate termination
      } else if (instance.instanceType.toLowerCase().includes('large') || 
                 instance.instanceType.toLowerCase().includes('xlarge')) {
        savings = monthlyCost * 0.6; // Downsize
      } else {
        savings = monthlyCost * 0.7; // Schedule auto-stop
      }
    } else if (wasteScore >= 60) {
      if (monthlyCost > 50) {
        savings = monthlyCost * 0.4; // Optimize instance size
      } else {
        savings = monthlyCost * 0.5; // Smart scheduling
      }
    } else {
      // Well-utilized instances
      if (monthlyCost > 200) {
        if (cpuUtil < 30) {
          savings = monthlyCost * 0.5; // Right-size
        }
      } else if (monthlyCost > 30 && monthlyCost <= 200) {
        if (instance.uptime && instance.uptime > 720) {
          savings = monthlyCost * 0.4; // Reserved instances
        }
      }
      
      // Additional spot instance recommendations
      if (monthlyCost > 30 && cpuUtil < 50 && !instance.instanceType.toLowerCase().includes('spot')) {
        savings = Math.max(savings, monthlyCost * 0.7); // Spot instances
      }
    }
    
    return total + savings;
  }, 0);
}

// Shared calculation for region breakdown from instances - consistent across dashboard and costs page
export function calculateRegionBreakdownFromInstances(instances: EC2Instance[], days: number = 7): Array<{ region: string; cost: number; percentage: number }> {
  const regionCosts: Record<string, number> = {};
  
  instances.forEach(instance => {
    const region = instance.region || 'Unknown';
    const dailyCost = instance.costPerHour * 24;
    const periodCost = dailyCost * days;
    
    regionCosts[region] = (regionCosts[region] || 0) + periodCost;
  });
  
  const totalCost = Object.values(regionCosts).reduce((sum, cost) => sum + cost, 0);
  
  return Object.entries(regionCosts).map(([region, cost]) => ({
    region,
    cost,
    percentage: totalCost > 0 ? (cost / totalCost) * 100 : 0
  })).sort((a, b) => b.cost - a.cost);
}

// Get top region from breakdown
export function getTopRegion(instances: EC2Instance[], days: number = 7): { name: string; cost: number } | undefined {
  const regionBreakdown = calculateRegionBreakdownFromInstances(instances, days);
  if (regionBreakdown.length === 0) return undefined;
  
  const top = regionBreakdown[0];
  return { name: top.region, cost: top.cost };
}

// Get top team from instances
export function getTopTeam(instances: EC2Instance[], days: number = 7): { name: string; cost: number } | undefined {
  const teamCosts: Record<string, number> = {};
  
  instances.forEach(instance => {
    if (instance.team) {
      const dailyCost = instance.costPerHour * 24;
      const periodCost = dailyCost * days;
      teamCosts[instance.team] = (teamCosts[instance.team] || 0) + periodCost;
    }
  });
  
  if (Object.keys(teamCosts).length === 0) return undefined;
  
  const entries = Object.entries(teamCosts);
  const topEntry = entries.reduce((max, current) => 
    current[1] > max[1] ? current : max
  );
  
  return { name: topEntry[0], cost: topEntry[1] };
}

// Get top instance from instances
export function getTopInstance(instances: EC2Instance[], days: number = 7): { name: string; cost: number } | undefined {
  if (instances.length === 0) return undefined;
  
  const topInstance = instances.reduce((max, current) => {
    const maxCost = max.costPerHour * 24 * days;
    const currentCost = current.costPerHour * 24 * days;
    return currentCost > maxCost ? current : max;
  });
  
  return { 
    name: topInstance.name || topInstance.id, 
    cost: topInstance.costPerHour * 24 * days 
  };
} 