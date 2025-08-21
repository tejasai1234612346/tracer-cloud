'use client';

import React, { createContext, useContext, useMemo } from 'react';
import { useCostOverview, TimeGranularity } from '../hooks/useCostOverview';
import { useInstances } from '../hooks/useInstances';
import { calculatePotentialSavings } from '../lib/utils/sharedCalculations';

interface CostContextType {
  // Unified cost data
  totalCost: number;
  dailyBurnRate: number;
  projectedMonthEnd: number;
  projectedMonthlySpend: number;
  budget: number;
  variance: number;
  variancePct: number;
  isOnTrack: boolean;
  
  // Period-specific data
  period: TimeGranularity;
  periodChangePct?: number;
  burnChangePct?: number;
  monthChangePct?: number;
  
  // Breakdown data
  regionBreakdown: Array<{ region: string; cost: number; percentage: number }>;
  trend: Array<{ timestamp: string; cost: number; region?: string; instanceType?: string; team?: string }>;
  trend24h: Array<{ timestamp: string; cost: number; region?: string; instanceType?: string; team?: string }>;
  trend7d: Array<{ timestamp: string; cost: number; region?: string; instanceType?: string; team?: string }>;
  
  // Anomalies
  anomalies: Array<{
    timestamp: string;
    cost: number;
    severity: 'low' | 'med' | 'high';
    driver: { type: 'instance' | 'team' | 'region'; name: string; id?: string };
    zScore: number;
  }>;
  
  // Top drivers
  topRegion?: { name: string; cost: number };
  topInstance?: { name: string; cost: number };
  topTeam?: { name: string; cost: number };
  
  // Instance data
  instances: Array<{
    id: string;
    name: string;
    instanceType: string;
    region: string;
    team?: string;
    state: string;
    costPerHour: number;
    cpuUtilization: number;
    memoryUtilization: number;
    wasteScore?: number;
  }>;
  
  // Potential savings
  potentialSavings: number;
  topOpportunity?: {
    id: string;
    name: string;
    wasteScore: number;
  };
  
  // Loading and error states
  isLoading: boolean;
  error?: Error;
  
  // Actions
  refetch: () => void;
  setPeriod: (period: TimeGranularity) => void;
}

const CostContext = createContext<CostContextType | undefined>(undefined);

export const useCostContext = () => {
  const context = useContext(CostContext);
  if (!context) {
    throw new Error('useCostContext must be used within a CostProvider');
  }
  return context;
};

interface CostProviderProps {
  children: React.ReactNode;
  defaultPeriod?: TimeGranularity;
}

export const CostProvider: React.FC<CostProviderProps> = ({ 
  children, 
  defaultPeriod = '7d' 
}) => {
  const [period, setPeriod] = React.useState<TimeGranularity>(defaultPeriod);
  
  const { 
    data: costOverview, 
    isLoading: costLoading, 
    error: costError, 
    refetch: refetchCosts 
  } = useCostOverview(period);
  
  const { 
    data: instancesData, 
    isLoading: instancesLoading, 
    error: instancesError 
  } = useInstances({});

  const instances = useMemo(() => instancesData?.data || [], [instancesData?.data]);

  // Calculate potential savings
  const potentialSavings = useMemo(() => {
    return instances.length > 0 ? calculatePotentialSavings(instances) : 0;
  }, [instances]);

  // Find top opportunity instance
  const topOpportunity = useMemo(() => {
    return instances.reduce((top, instance) => {
      if (instance.wasteScore && (!top || (top.wasteScore && instance.wasteScore > top.wasteScore))) {
        return instance;
      }
      return top;
    }, null as typeof instances[0] | null);
  }, [instances]);

  // Calculate budget metrics
  const budgetMetrics = useMemo(() => {
    const budget = costOverview?.budget || 0;
    const projected = costOverview?.projectedMonthlySpend || 0;
    const variance = projected - budget;
    const variancePct = budget > 0 ? (variance / budget) * 100 : 0;
    const isOnTrack = projected <= budget;
    
    return { budget, projected, variance, variancePct, isOnTrack };
  }, [costOverview]);

  const contextValue = useMemo(() => ({
    // Unified cost data
    totalCost: costOverview?.totalCost || 0,
    dailyBurnRate: costOverview?.dailyBurnRate || 0,
    projectedMonthEnd: costOverview?.projectedMonthEnd || 0,
    projectedMonthlySpend: costOverview?.projectedMonthlySpend || 0,
    budget: budgetMetrics.budget,
    variance: budgetMetrics.variance,
    variancePct: budgetMetrics.variancePct,
    isOnTrack: budgetMetrics.isOnTrack,
    
    // Period-specific data
    period,
    periodChangePct: costOverview?.periodChangePct,
    burnChangePct: costOverview?.burnChangePct,
    monthChangePct: costOverview?.monthChangePct,
    
    // Breakdown data
    regionBreakdown: costOverview?.regionBreakdown || [],
    trend: costOverview?.trend || [],
    trend24h: costOverview?.trend24h || [],
    trend7d: costOverview?.trend7d || [],
    
    // Anomalies
    anomalies: costOverview?.anomalies || [],
    
    // Top drivers
    topRegion: costOverview?.topRegion,
    topInstance: costOverview?.topInstance,
    topTeam: costOverview?.topTeam,
    
    // Instance data
    instances: instances.map(instance => ({
      id: instance.id,
      name: instance.name || instance.id,
      instanceType: instance.instanceType,
      region: instance.region,
      team: instance.team,
      state: instance.state,
      costPerHour: instance.costPerHour,
      cpuUtilization: instance.cpuUtilization || 0,
      memoryUtilization: instance.memoryUtilization || 0,
      wasteScore: instance.wasteScore,
    })),
    
    // Potential savings
    potentialSavings,
    topOpportunity: topOpportunity ? {
      id: topOpportunity.id,
      name: topOpportunity.name || topOpportunity.id,
      wasteScore: topOpportunity.wasteScore || 0,
    } : undefined,
    
    // Loading and error states
    isLoading: costLoading || instancesLoading,
    error: costError || instancesError || undefined,
    
    // Actions
    refetch: refetchCosts,
    setPeriod,
  }), [
    costOverview,
    instances,
    period,
    potentialSavings,
    topOpportunity,
    budgetMetrics,
    costLoading,
    instancesLoading,
    costError,
    instancesError,
    refetchCosts,
    setPeriod,
  ]);

  return (
    <CostContext.Provider value={contextValue}>
      {children}
    </CostContext.Provider>
  );
}; 