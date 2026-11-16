import React from 'react';
import { notFound } from 'next/navigation';
import { getServerConfig } from '@/lib/serverConfig';
import { TestToolsClient } from './TestToolsClient';

export const metadata = {
  title: 'SSLCommerz QA Testing Tools | Horizon Voyages Admin',
  description: 'Gateway testing tools, sandbox credential reference, and diagnostics.',
};

export default function AdminPaymentTestToolsPage() {
  const config = getServerConfig();

  // Guard: Only available in development environment
  if (config.APP_ENV !== 'development') {
    notFound();
  }

  const safeConfig = {
    APP_ENV: config.APP_ENV,
    SSLCOMMERZ_IS_LIVE: config.SSLCOMMERZ_IS_LIVE,
    SSLCOMMERZ_STORE_ID: config.SSLCOMMERZ_STORE_ID,
    SSLCOMMERZ_STORE_PASSWORD: config.SSLCOMMERZ_STORE_PASSWORD ? 'configured' : '',
    APP_BASE_URL: config.APP_BASE_URL,
    PAYMENT_PROVIDER: config.PAYMENT_PROVIDER,
  };

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <TestToolsClient envConfig={safeConfig} />
    </div>
  );
}
