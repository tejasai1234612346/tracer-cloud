import { useQuery } from '@tanstack/react-query';
import { fetchCostData } from '../lib/api-service';
import { queryKeys } from '../lib/react-query-config';
import { CostBreakdownData } from '../types';

export interface CostFilters {
  days?: number;
  region?: string;
  service?: string;
  granularity?: 'DAILY' | 'MONTHLY';
  breakdownType?: 'region' | 'instanceType' | 'service';
  type?: 'trends';
}

export const useCosts = (filters: CostFilters = {}) => {
  const { days = 30, region, service, granularity = 'MONTHLY' } = filters;

  return useQuery({
    queryKey: queryKeys.costs({ days, region, service, granularity }),
    queryFn: async () => {
      try {
        // First try to get unified data from dashboard API (same as dashboard)
        const dashboardResponse = await fetch('/api/dashboard');
        if (dashboardResponse.ok) {
          const dashboardData = await dashboardResponse.json();
          if (dashboardData.success && dashboardData.data) {
            // Transform dashboard data to match CostBreakdownData format
            const costData = dashboardData.data.costData;
            const summary = dashboardData.data.summary;
            
            return {
              regionData: Object.entries(costData?.regionCosts || {}).map(([name, value]) => ({
                name,
                value: Number(value) / 30, // Convert monthly to daily for consistency
                color: '#3182ce'
              })),
              instanceTypeData: Object.entries(costData?.instanceTypeCosts || {}).map(([name, value]) => ({
                name,
                value: Number(value) / 30, // Convert monthly to daily for consistency
                color: '#38a169'
              })),
              dailyTrend: (costData?.dailyTrends || []).map((trend: { cost: number; date: string }) => ({
                cost: Number(trend.cost),
                date: trend.date
              })),
              totals: {
                regionCost: summary.totalCost / 30, // Convert monthly to daily
                instanceTypeCost: summary.totalCost / 30, // Convert monthly to daily
              }
            };
          }
        }
        
        // Fallback to original cost API
        const response = await fetchCostData(days);
        return response;
      } catch (error) {
        console.error('Error in useCosts:', error);
        throw new Error(
          error instanceof Error 
            ? error.message 
            : 'Failed to fetch cost data from AWS'
        );
      }
    },
    staleTime: 10 * 60 * 1000, // 10 minutes - cost data changes less frequently
    gcTime: 30 * 60 * 1000, // 30 minutes cache
    refetchOnWindowFocus: false,
    retry: (failureCount, error) => {
      // Don't retry on 401/403 (permission errors)
      if (error instanceof Error && error.message.includes('401')) return false;
      if (error instanceof Error && error.message.includes('403')) return false;
      // Retry up to 3 times for other errors
      return failureCount < 3;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 10000),
    select: (data: CostBreakdownData) => {
      try {
        // Transform and validate data
        const transformedData = {
          ...data,
          regionData: data.regionData?.map(item => ({
            ...item,
            value: Number(item.value) || 0,
            color: item.color || '#3182ce'
          })) || [],
          instanceTypeData: data.instanceTypeData?.map(item => ({
            ...item,
            value: Number(item.value) || 0,
            color: item.color || '#38a169'
          })) || [],
          dailyTrend: data.dailyTrend?.map(item => ({
            ...item,
            cost: Number(item.cost) || 0,
            date: item.date || new Date().toISOString().split('T')[0]
          })) || [],
          totals: {
            regionCost: Number(data.totals?.regionCost) || 0,
            instanceTypeCost: Number(data.totals?.instanceTypeCost) || 0,
          }
        };

        return transformedData;
      } catch (transformError) {
        console.error('Error transforming cost data:', transformError);
        throw new Error('Failed to process cost data');
      }
    },
  });
};

// Hook for specific cost breakdowns
export const useCostBreakdown = (breakdownType: 'region' | 'instanceType' | 'service') => {
  const { data: costData, isLoading, error } = useCosts({ days: 30 });
  
  return {
    data: costData ? (() => {
      switch (breakdownType) {
        case 'region':
          return costData.regionData;
        case 'instanceType':
          return costData.instanceTypeData;
        default:
          return costData.regionData; // fallback
      }
    })() : [],
    isLoading,
    error
  };
};

// Hook for cost trends
export const useCostTrends = (days: number = 7) => {
  const { data: costData, isLoading, error } = useCosts({ days });
  
  return {
    data: costData?.dailyTrend || [],
    isLoading,
    error
  };
}; 