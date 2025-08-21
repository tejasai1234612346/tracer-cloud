# Data Consistency Fixes

## Issues Identified

1. **Potential Savings Mismatch**: Dashboard and Instances pages showed different potential savings values
2. **Region Breakdown Inconsistency**: Dashboard and Costs pages showed different region cost breakdowns

## Root Causes

### Potential Savings Issue
- **Dashboard**: Used simple calculation `wasteScore > 50` with 30% savings estimate
- **Instances Page**: Used complex AI insights with detailed recommendations summing to `totalSavings`

### Region Breakdown Issue
- **Dashboard**: Used data from `useCostOverview` hook with trend-based calculations
- **Costs Page**: Used data from `calculateInstanceBreakdowns` with instance-based calculations

## Solutions Implemented

### 1. Created Shared Calculation Utilities (`lib/utils/sharedCalculations.ts`)

#### `calculatePotentialSavings(instances: EC2Instance[]): number`
- Unified savings calculation using the same detailed logic as instances page
- Considers waste score, monthly cost, instance type, and CPU utilization
- Uses consistent percentages: 90% (termination), 60% (downsize), 70% (schedule), etc.

#### `calculateRegionBreakdownFromInstances(instances: EC2Instance[], days: number): Array<{ region, cost, percentage }>`
- Consistent region cost calculation based on instance data
- Accounts for specified time period (days)
- Provides sorted results by cost (highest first)

#### Helper Functions
- `getTopRegion(instances, days)`: Returns top region with cost
- `getTopTeam(instances, days)`: Returns top team with cost  
- `getTopInstance(instances, days)`: Returns top instance with cost

### 2. Updated Dashboard Page (`app/dashboard/page.tsx`)

```typescript
// Before: Simple 30% calculation
const potentialSavings = instancesData?.data?.reduce((total, instance) => {
  if (instance.wasteScore && instance.wasteScore > 50) {
    return total + (instance.costPerHour * 24 * 30 * 0.3);
  }
  return total;
}, 0) || 0;

// After: Shared detailed calculation
const potentialSavings = useMemo(() => {
  return instancesData?.data ? calculatePotentialSavings(instancesData.data) : 0;
}, [instancesData?.data]);
```

### 3. Updated Cost Overview Hook (`hooks/useCostOverview.ts`)

```typescript
// Before: Custom calculation functions
const topRegion = calculateTopRegion(trend);
const topInstance = calculateTopInstance(instances);
const topTeam = calculateTopTeam(trend);

// After: Shared calculation functions
const periodDays = period === '24h' ? 1 : period === '7d' ? 7 : 30;
const topRegion = getTopRegion(instances, periodDays);
const topInstance = getTopInstance(instances, periodDays);
const topTeam = getTopTeam(instances, periodDays);
```

### 4. Updated Costs Page (`components/CostAttribution.tsx`)

```typescript
// Before: Local breakdown calculation
const regionData = Object.entries(breakdowns.regionCosts)
  .map(([name, value]) => ({ name, value }))
  .sort((a, b) => b.value - a.value);

// After: Shared calculation
const sharedRegionBreakdown = calculateRegionBreakdownFromInstances(instances, filters.days || 30);
const regionData = sharedRegionBreakdown.map(region => ({
  name: region.region,
  value: region.cost
}));
```

## Validation

### Before Fix
- Dashboard potential savings: ~$X (30% of high waste instances)
- Instances page potential savings: ~$Y (detailed AI insights)
- Dashboard regions: Based on cost trend data
- Costs page regions: Based on instance cost calculations

### After Fix
- **Consistent potential savings** across Dashboard and Instances pages
- **Consistent region breakdowns** across Dashboard and Costs pages
- **Unified calculation logic** ensures data integrity
- **Period-aware calculations** for accurate comparisons

## Benefits

1. **Data Integrity**: All pages now show consistent financial metrics
2. **User Trust**: Eliminates confusion from conflicting numbers
3. **Maintainability**: Single source of truth for calculations
4. **Accuracy**: More sophisticated savings calculations provide better estimates
5. **Extensibility**: Easy to add new metrics using shared utilities

## Testing

To verify consistency:
1. Navigate to Dashboard page and note potential savings value
2. Navigate to Instances page and verify same potential savings in summary
3. Compare region breakdown on Dashboard with region chart on Costs page
4. Values should now match across all pages

## Future Considerations

- Consider centralizing all financial calculations in a dedicated service
- Add unit tests for shared calculation functions
- Monitor for any new calculation discrepancies in future features 