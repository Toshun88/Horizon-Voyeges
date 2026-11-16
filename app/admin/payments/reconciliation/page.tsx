import React from 'react';
import { ReconciliationClient } from './ReconciliationClient';

export const metadata = {
  title: 'Payments Reconciliation | Horizon Voyages Admin',
  description: 'Automated gateway transaction reconciliation, balance auditing, and ledger synchronisation.',
};

export default function AdminReconciliationPage() {
  return (
    <div className="p-6 max-w-7xl mx-auto">
      <ReconciliationClient />
    </div>
  );
}
