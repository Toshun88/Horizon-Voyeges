import React from 'react';
import CustomerListClient from './CustomerListClient';

export const metadata = {
  title: 'Customer Directory & 360 CRM | Horizon Voyages',
  description: 'Manage traveler profiles, lifetime value, and compliance records.',
};

export default function CustomerListPage() {
  return <CustomerListClient />;
}
