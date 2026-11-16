import React from 'react';
import CampaignsClient from './CampaignsClient';

export const metadata = {
  title: 'Consent-Gated Campaigns | Horizon Voyages Marketing CRM',
  description: 'Broadcast campaigns with strict recorded consent checks, quiet hours enforcement, and 1-click unsubscribe links.',
};

export default function CampaignsPage() {
  return <CampaignsClient />;
}
