import React from 'react';
import SalesPipelineClient from './SalesPipelineClient';

export const metadata = {
  title: 'Sales CRM & Opportunity Pipeline | Horizon Voyages',
  description: 'Manage holiday package leads, corporate inquiries, and conversion stages.',
};

export default function PipelinePage() {
  return <SalesPipelineClient />;
}
