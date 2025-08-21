'use client';

import CostAttribution from "../../components/CostAttribution";
import ErrorBoundary from "../../components/ErrorBoundary";

export default function CostsPage() {
  return (
    <ErrorBoundary>
      <CostAttribution />
    </ErrorBoundary>
  );
}
