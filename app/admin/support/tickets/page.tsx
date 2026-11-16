import React from 'react';
import SupportTicketsClient from './SupportTicketsClient';

export const metadata = {
  title: 'Support Tickets & SLA Engine | Horizon Voyages CRM',
  description: 'Manage passenger support tickets, SLA deadlines, priority escalations, and resolution notes.',
};

export default function SupportTicketsPage() {
  return <SupportTicketsClient />;
}
