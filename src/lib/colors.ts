// Centralized color management for the application
export const COLORS = {
  // Primary Colors
  PRIMARY: '#280883',
  PRIMARY_LIGHT: '#f0f0ff',
  PRIMARY_DARK: '#200666',
  
  // Brand Colors
  BRAND: {
    50: '#f0f0ff',
    100: '#e0e0ff',
    200: '#c0c0ff',
    300: '#a0a0ff',
    400: '#8080ff',
    500: '#280883',
    600: '#200666',
    700: '#180449',
    800: '#100333',
    900: '#080216',
  },
  
  // Gray Scale
  GRAY: {
    50: '#f8fafc',
    100: '#f1f5f9',
    200: '#e2e8f0',
    300: '#cbd5e1',
    400: '#94a3b8',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    800: '#1e293b',
    900: '#0f172a',
  },
  
  // Status Colors
  SUCCESS: {
    50: '#f0fdf4',
    100: '#dcfce7',
    500: '#22c55e',
    600: '#16a34a',
  },
  
  WARNING: {
    50: '#fffbeb',
    100: '#fef3c7',
    500: '#f59e0b',
    600: '#d97706',
  },
  
  ERROR: {
    50: '#fef2f2',
    100: '#fee2e2',
    500: '#ef4444',
    600: '#dc2626',
  },
} as const;

// Helper functions for color usage
export const getColorScheme = (type: 'primary' | 'success' | 'warning' | 'error' | 'gray') => {
  switch (type) {
    case 'primary':
      return 'brand';
    case 'success':
      return 'success';
    case 'warning':
      return 'warning';
    case 'error':
      return 'error';
    case 'gray':
      return 'gray';
    default:
      return 'gray';
  }
};

export const getStatusColor = (status: 'running' | 'stopped' | 'terminated' | 'pending' | 'stopping') => {
  switch (status) {
    case 'running':
      return COLORS.SUCCESS[500];
    case 'stopped':
      return COLORS.WARNING[500];
    case 'terminated':
      return COLORS.ERROR[500];
    case 'pending':
    case 'stopping':
      return COLORS.GRAY[500];
    default:
      return COLORS.GRAY[500];
  }
};

export const getUtilizationColor = (utilization: number) => {
  if (utilization > 80) return COLORS.ERROR[500];
  if (utilization > 50) return COLORS.WARNING[500];
  return COLORS.SUCCESS[500];
};

// CSS Custom Properties for use in styled-components or CSS
export const CSS_VARS = {
  '--color-primary': COLORS.PRIMARY,
  '--color-primary-light': COLORS.PRIMARY_LIGHT,
  '--color-primary-dark': COLORS.PRIMARY_DARK,
  '--color-brand-50': COLORS.BRAND[50],
  '--color-brand-100': COLORS.BRAND[100],
  '--color-brand-200': COLORS.BRAND[200],
  '--color-brand-300': COLORS.BRAND[300],
  '--color-brand-400': COLORS.BRAND[400],
  '--color-brand-500': COLORS.BRAND[500],
  '--color-brand-600': COLORS.BRAND[600],
  '--color-brand-700': COLORS.BRAND[700],
  '--color-brand-800': COLORS.BRAND[800],
  '--color-brand-900': COLORS.BRAND[900],
} as const; 