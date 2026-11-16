import React from 'react';
import OmnichannelInboxClient from './OmnichannelInboxClient';

export const metadata = {
  title: 'Omnichannel Support Inbox | Horizon Voyages CRM',
  description: 'Shared customer support inbox across WhatsApp, Web Chat, Email, and SMS',
};

export default function SupportInboxPage() {
  return <OmnichannelInboxClient />;
}
