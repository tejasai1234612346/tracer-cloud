'use client';

import React from 'react';
import UtilizationTimeline from '../../components/UtilizationTimeline';
import ErrorBoundary from '../../components/ErrorBoundary';

const TimelinePage: React.FC = () => {
  return (
    <ErrorBoundary>
      <UtilizationTimeline />
    </ErrorBoundary>
  );
};

export default TimelinePage;
