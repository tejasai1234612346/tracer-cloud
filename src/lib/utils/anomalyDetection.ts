export interface AnomalyMarker {
  index: number;
  value: number;
  type: 'spike' | 'drop';
  timestamp: string | number;
  percentageChange: number;
}

export function computeAnomalies(
  points: Array<{ timestamp: string | number; cost: number }>, 
  window = 5
): AnomalyMarker[] {
  const result: AnomalyMarker[] = [];
  
  for (let i = window; i < points.length; i++) {
    const windowVals = points.slice(i - window, i).map(p => p.cost);
    const mean = windowVals.reduce((a, b) => a + b, 0) / windowVals.length;
    const variance = windowVals.reduce((s, v) => s + Math.pow(v - mean, 2), 0) / windowVals.length;
    const std = Math.sqrt(variance);
    const v = points[i].cost;
    
    if (std > 0) {
      const zScore = Math.abs(v - mean) / std;
      
      if (zScore > 2.5) {
        const type = v > mean ? 'spike' : 'drop';
        const percentageChange = mean > 0 ? ((v - mean) / mean) * 100 : 0;
        
        const timestamp = typeof points[i].timestamp === 'string' 
          ? points[i].timestamp 
          : new Date(points[i].timestamp).toISOString();
          
        result.push({
          index: i,
          value: v,
          type,
          timestamp,
          percentageChange: Math.abs(percentageChange),
        });
      }
    }
  }
  
  return result;
} 