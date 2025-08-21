export type MetricPoint = { 
  ts: string; 
  cpu: number; 
  mem: number; 
  gpu?: number; 
};

export type MetricsResponse = {
  points: MetricPoint[];            // ordered oldest -> newest
  hasGpu: boolean;                  // true if GPU series expected
};

export type Insights = {
  idleHours: number;            // total time < 10% util (CPU) in window
  offHoursIdleHours: number;    // idle in 20:00–08:00 UTC + weekends
  peakEvents: Array<{ ts: string; metric: 'cpu' | 'gpu'; value: number }>;
  memCeil: number;              // max memory %
  suggestions: string[];        // copy-ready lines
};

// Rolling average helper
export function rollingAvg(values: number[], k = 7): number[] {
  const out: number[] = [];
  for (let i = 0; i < values.length; i++) {
    const s = Math.max(0, i - k + 1);
    const slice = values.slice(s, i + 1);
    out.push(slice.reduce((a, b) => a + b, 0) / slice.length);
  }
  return out;
}

// Detect spikes
export function findSpikes(
  series: number[],
  ts: string[],
  threshold = 90
): Array<{ ts: string; value: number }> {
  const res: Array<{ ts: string; value: number }> = [];
  for (let i = 1; i < series.length; i++) {
    if (series[i] > threshold && series[i - 1] > threshold) {
      res.push({ ts: ts[i - 1], value: series[i - 1] });
    }
  }
  return res;
}

// Check if timestamp is during off-hours (20:00–08:00 UTC weekdays + full weekends)
export function isOffHours(timestamp: string): boolean {
  const date = new Date(timestamp);
  const hour = date.getUTCHours();
  const day = date.getUTCDay();
  
  // Weekends (0 = Sunday, 6 = Saturday)
  if (day === 0 || day === 6) return true;
  
  // Weekdays 20:00–08:00 UTC
  return hour >= 20 || hour < 8;
}

// Analyze metrics and generate insights
export function analyze(points: MetricPoint[]): Insights {
  if (points.length === 0) {
    return {
      idleHours: 0,
      offHoursIdleHours: 0,
      peakEvents: [],
      memCeil: 0,
      suggestions: []
    };
  }

  const cpuValues = points.map(p => p.cpu);
  const memValues = points.map(p => p.mem);
  const gpuValues = points.map(p => p.gpu).filter((g): g is number => g !== undefined);
  const timestamps = points.map(p => p.ts);

  // Calculate time resolution (assume points are evenly spaced)
  const totalHours = points.length > 1 
    ? (new Date(points[points.length - 1].ts).getTime() - new Date(points[0].ts).getTime()) / (1000 * 60 * 60)
    : 0;
  
  const pointResolutionHours = totalHours / Math.max(1, points.length - 1);

  // Find idle periods (CPU < 10% for >= 10 continuous minutes)
  let idleMinutes = 0;
  let offHoursIdleMinutes = 0;
  let consecutiveIdlePoints = 0;
  const minIdlePoints = Math.max(1, Math.ceil(10 / (pointResolutionHours * 60))); // 10 minutes worth of points

  for (let i = 0; i < points.length; i++) {
    const point = points[i];
    const isIdle = point.cpu < 10;
    
    if (isIdle) {
      consecutiveIdlePoints++;
      if (consecutiveIdlePoints >= minIdlePoints) {
        idleMinutes += pointResolutionHours * 60;
        if (isOffHours(point.ts)) {
          offHoursIdleMinutes += pointResolutionHours * 60;
        }
      }
    } else {
      consecutiveIdlePoints = 0;
    }
  }

  // Find peak events (CPU or GPU > 90% for >= 2 consecutive points)
  const cpuSpikes = findSpikes(cpuValues, timestamps, 90);
  const gpuSpikes = gpuValues.length > 0 ? findSpikes(gpuValues, timestamps, 90) : [];
  
  const peakEvents = [
    ...cpuSpikes.map(spike => ({ ...spike, metric: 'cpu' as const })),
    ...gpuSpikes.map(spike => ({ ...spike, metric: 'gpu' as const }))
  ];

  // Memory ceiling
  const memCeil = Math.max(...memValues);

  // Generate suggestions
  const suggestions: string[] = [];
  
  // Idle time suggestions
  const idleRatio = idleMinutes / (totalHours * 60);
  if (idleRatio >= 0.3) {
    suggestions.push("Consistent idle periods — add stop schedule nights/weekends");
  } else if (idleRatio >= 0.1) {
    suggestions.push("Moderate idle time — consider scheduling optimization");
  }

  // Off-hours idle suggestions
  const offHoursIdleRatio = offHoursIdleMinutes / (totalHours * 60);
  if (offHoursIdleRatio >= 0.3) {
    suggestions.push("Enable auto-stop nights/weekends");
  }

  // Memory headroom suggestions
  if (memCeil < 30) {
    suggestions.push("Memory headroom high — consider downsizing or compute-optimized family");
  } else if (memCeil < 50) {
    suggestions.push("Memory utilization low — potential for optimization");
  }

  // Spike suggestions
  if (peakEvents.length >= 3) {
    suggestions.push("Spiky CPU — add queue/batch or autoscaling");
  } else if (peakEvents.length >= 1) {
    suggestions.push("Occasional spikes detected — monitor for patterns");
  }

  // GPU suggestions
  if (points.some(p => p.gpu !== undefined) && gpuValues.length === 0) {
    suggestions.push("GPU metrics unavailable — check CloudWatch config");
  }

  return {
    idleHours: idleMinutes / 60,
    offHoursIdleHours: offHoursIdleMinutes / 60,
    peakEvents,
    memCeil,
    suggestions
  };
} 