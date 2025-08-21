import { EC2Instance, DashboardSummary, WasteAnalysis, FilterOptions, CostBreakdownData } from '../types';

// API base URL
const API_BASE = '/api';

// Generic API fetch function
async function apiFetch<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(error.error || `HTTP ${response.status}`);
  }

  const data = await response.json();
  return data;
}

// Dashboard API
export async function fetchDashboardData(): Promise<{
  summary: DashboardSummary;
  wasteAnalysis: WasteAnalysis;
  recentInstances: EC2Instance[];
}> {
  const res = await apiFetch<{ success: boolean; data: { summary: DashboardSummary; wasteAnalysis: WasteAnalysis; recentInstances: EC2Instance[] } }>(
    '/dashboard'
  );
  return res.data;
}

// Instances API
export async function fetchInstances(filters?: Partial<FilterOptions>): Promise<{
  data: EC2Instance[];
  total: number;
}> {
  const params = new URLSearchParams();
  
  if (filters?.region) params.append('region', filters.region);
  if (filters?.instanceType) params.append('instanceType', filters.instanceType);
  if (filters?.team) params.append('team', filters.team);
  if (filters?.state) params.append('state', filters.state);

  const endpoint = `/instances?${params.toString()}`;
  
  const result = await apiFetch<{ data: EC2Instance[]; total: number }>(endpoint);
  
  return result;
}

// Cost API
export const fetchCostData = async (days: number = 30): Promise<CostBreakdownData> => {
  try {
    const endpoint = `/costs?days=${days}`;
    const response = await apiFetch<{ success: boolean; data: CostBreakdownData }>(endpoint);
    
    // The API returns { success: true, data: { data: [...], summary: {...} } }
    // We need to return the inner data structure
    if (response.success && response.data) {
      return response.data;
    }
    
    throw new Error('Failed to fetch cost data');
  } catch (error) {
    console.error('Error fetching cost data:', error);
    throw error;
  }
};

// Timeline API
export async function fetchTimelineData(days: number = 7): Promise<{
  data: Array<{
    timestamp: string;
    cpuUtilization: number;
    memoryUtilization: number;
    gpuUtilization?: number;
  }>;
  summary: {
    cpu: { average: number; max: number; min: number; current: number };
    memory: { average: number; max: number; min: number; current: number };
    gpu?: { average: number; max: number; min: number; current: number };
  };
}> {
  const endpoint = `/timeline?days=${days}`;
  const response = await apiFetch<{ 
    success: boolean; 
    data: {
      data: Array<{ 
        timestamp: string; 
        cpuUtilization: number; 
        memoryUtilization: number; 
        gpuUtilization?: number; 
      }>;
      summary: { 
        cpu: { average: number; max: number; min: number; current: number };
        memory: { average: number; max: number; min: number; current: number };
        gpu?: { average: number; max: number; min: number; current: number };
      };
    };
    source: string;
  }>(endpoint);
  
  if (response.success && response.data) {
    return response.data;
  }
  
  throw new Error('Failed to fetch timeline data');
}

// Live Cost Overview API (combines multiple endpoints)
export async function fetchLiveCostOverview(): Promise<{
  dashboard: {
    summary: DashboardSummary;
    wasteAnalysis: WasteAnalysis;
  };
  costs: {
    regionData: Array<{ name: string; value: number; color: string }>;
    dailyTrend: Array<{ date: string; cost: number }>;
  };
  instances: {
    data: EC2Instance[];
    total: number;
  };
}> {
  const [dashboard, costs, instances] = await Promise.all([
    fetchDashboardData(),
    fetchCostData(7), // Last 7 days for live view
    fetchInstances(),
  ]);

  return {
    dashboard,
    costs,
    instances,
  };
} 