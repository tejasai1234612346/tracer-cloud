import { useQuery } from '@tanstack/react-query';
import { fetchTimelineData } from '../lib/api-service';
import { queryKeys } from '../lib/react-query-config';

export interface TimelineFilters {
  days?: number;
  instanceId?: string;
}

export const useTimeline = (filters: TimelineFilters = {}) => {
  const { days = 7 } = filters;

  return useQuery({
    queryKey: queryKeys.timeline(filters),
    queryFn: async () => {
      try {
        const response = await fetchTimelineData(days);
        return response;
      } catch (error) {
        throw new Error(
          error instanceof Error 
            ? error.message 
            : 'Failed to fetch timeline data from AWS'
        );
      }
    },
    staleTime: 2 * 60 * 1000, // 2 minutes - timeline data changes frequently
    refetchOnWindowFocus: false,
    retry: (failureCount, error) => {
      // Don't retry on 401/403 (permission errors)
      if (error instanceof Error && error.message.includes('401')) return false;
      if (error instanceof Error && error.message.includes('403')) return false;
      // Retry up to 3 times for other errors
      return failureCount < 3;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 5000),
  });
};

export const useInstanceTimeline = (instanceId: string, days: number = 7) => {
  return useQuery({
    queryKey: queryKeys.instanceTimeline(instanceId, days),
    queryFn: async () => {
      try {
        const response = await fetchTimelineData(days);
        return response;
      } catch (error) {
        throw new Error(
          error instanceof Error 
            ? error.message 
            : 'Failed to fetch instance timeline data from AWS'
        );
      }
    },
    staleTime: 1 * 60 * 1000, // 1 minute - instance-specific data changes very frequently
    refetchOnWindowFocus: false,
    retry: (failureCount, error) => {
      // Don't retry on 401/403 (permission errors)
      if (error instanceof Error && error.message.includes('401')) return false;
      if (error instanceof Error && error.message.includes('403')) return false;
      // Retry up to 2 times for other errors
      return failureCount < 2;
    },
    retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 3000),
  });
}; 