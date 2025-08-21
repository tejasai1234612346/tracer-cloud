export const formatUsd = (n: number): string => {
  if (n === 0) return '$0.00';
  if (n < 0.01) return '$0.01'; // Round very small values to minimum $0.01
  if (n < 1) return `$${n.toFixed(2)}`; // Show 2 decimal places for sub-dollar amounts
  return `$${n.toFixed(2)}`; // Show 2 decimal places for dollar amounts
};

export const daysInMonth = (d = new Date()): number => {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
};

export const formatTimestamp = (timestamp: string, period: '24h' | '7d'): string => {
  const date = new Date(timestamp);
  
  if (period === '24h') {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
  } else {
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  }
};

// Simple chart formatter that rounds very small values to readable format
export const formatChartValue = (value: number): string => {
  if (value === 0) return '$0';
  if (value < 0.01) return '$0.01'; // Round to minimum readable value
  if (value < 1) return `$${value.toFixed(2)}`; // Show cents
  return `$${value.toFixed(2)}`; // Show dollars
}; 