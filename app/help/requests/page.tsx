import React from 'react';
import MyRequestsClient from './MyRequestsClient';

export const metadata = {
  title: 'Track My Support Request | Horizon Voyages Help Centre',
  description: 'Self-service status tracking and real-time updates for your Horizon Voyages tickets and complaints.',
};

export default function MyRequestsPage() {
  return <MyRequestsClient />;
}
