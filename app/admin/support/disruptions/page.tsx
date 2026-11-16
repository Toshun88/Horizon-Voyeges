import React from 'react';
import DisruptionsClient from './DisruptionsClient';

export const metadata = {
  title: 'Disruption & Incident Manager | Horizon Voyages Support',
  description: 'Identify affected passengers across train, bus, launch and flight schedules, broadcast alerts, and issue 100% waiver refunds.',
};

export default function DisruptionsPage() {
  return <DisruptionsClient />;
}
