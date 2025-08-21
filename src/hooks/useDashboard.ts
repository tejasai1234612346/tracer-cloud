import { useQuery } from '@tanstack/react-query';
import { fetchDashboardData } from '../lib/api-service';
import { queryKeys } from '../lib/react-query-config';
import { DashboardData } from '../types';

export function useDashboard() {
  return useQuery<DashboardData>({
    queryKey: queryKeys.dashboard(),
    queryFn: fetchDashboardData,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchOnWindowFocus: false,
  });
} 