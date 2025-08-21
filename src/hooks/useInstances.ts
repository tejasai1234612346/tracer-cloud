import { useQuery } from '@tanstack/react-query';
import { fetchInstances } from '../lib/api-service';
import { FilterOptions, EC2Instance } from '../types';

export const useInstances = (filters?: Partial<FilterOptions>) => {
  return useQuery<{
    data: EC2Instance[];
    total: number;
  }>({
    queryKey: ['instances', filters],
    queryFn: () => fetchInstances(filters),
    staleTime: 5 * 60 * 1000, // Data stays fresh for 5 minutes
    gcTime: 10 * 60 * 1000, // Cache for 10 minutes
    refetchOnWindowFocus: false, // Don't refetch when tab becomes active
    refetchOnMount: false, // Don't refetch when component mounts if data exists
  });
}; 