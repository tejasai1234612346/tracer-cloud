import { QueryClient } from '@tanstack/react-query';
import { FilterOptions } from '../types';
import { CostFilters } from '../hooks/useCosts';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Data is considered fresh for 5 minutes
      staleTime: 5 * 60 * 1000,
      // Cache data for 10 minutes
      gcTime: 10 * 60 * 1000,
      // Retry failed requests 3 times
      retry: 3,
      // Retry delay increases exponentially
      retryDelay: (attemptIndex: number) => Math.min(1000 * 2 ** attemptIndex, 30000),
      // Don't refetch on window focus for better UX
      refetchOnWindowFocus: false,
      // Don't refetch on reconnect immediately
      refetchOnReconnect: false,
    },
    mutations: {
      // Retry mutations once
      retry: 1,
    },
  },
});

// Query keys for consistent caching
export const queryKeys = {
  instances: (filters?: Partial<FilterOptions>) => ['instances', filters],
  dashboard: () => ['dashboard'],
  costs: (params?: number | CostFilters) => ['costs', params],
  timeline: (filters?: { days?: number; instanceId?: string }) => ['timeline', filters],
  instanceTimeline: (instanceId: string, days: number) => ['instanceTimeline', instanceId, days],
} as const;

// Example of how React Query would improve our current code:
/*
// Current approach (lots of boilerplate):
const [instances, setInstances] = useState([]);
const [loading, setLoading] = useState(true);
const [error, setError] = useState(null);

const loadInstances = async () => {
  try {
    setLoading(true);
    setError(null);
    const response = await fetchInstances();
    setInstances(response.data);
  } catch (err) {
    setError(err.message);
  } finally {
    setLoading(false);
  }
};

// React Query approach (much cleaner):
const { data: instances, isLoading, error, refetch } = useQuery({
  queryKey: queryKeys.instances(filters),
  queryFn: () => fetchInstances(filters),
  staleTime: 5 * 60 * 1000, // 5 minutes
  refetchOnWindowFocus: false,
});

// Benefits:
// ✅ Automatic caching
// ✅ Background refetching
// ✅ Error retry
// ✅ Loading states
// ✅ Deduplication
// ✅ Optimistic updates
// ✅ DevTools
*/ 