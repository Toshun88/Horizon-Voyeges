import { redirect } from 'next/navigation';
import { getCurrentSession } from '@/lib/auth/session';
import { CounterReportsClient } from './CounterReportsClient';

export const metadata = {
  title: 'Daily Counter Reports & Audits | Horizon Voyages',
  description: 'Shift reconciliations, gross sales breakdowns, tender audits, and corporate credit management',
};

export default async function CounterReportsPage() {
  const session = await getCurrentSession();

  if (!session) {
    redirect('/admin/login?redirect=/counter/reports');
  }

  if (!['STAFF', 'ADMIN'].includes(session.user.role)) {
    redirect('/account');
  }

  const initialDate = new Date().toISOString().slice(0, 10);

  return <CounterReportsClient initialDate={initialDate} />;
}
