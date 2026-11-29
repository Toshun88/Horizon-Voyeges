'use client';

import React, { useEffect } from 'react';
import Script from 'next/script';
import { useReportWebVitals } from 'next/web-vitals';

export function Analytics() {
  const gaId = process.env.NEXT_PUBLIC_GA_ID;
  const fbPixelId = process.env.NEXT_PUBLIC_FB_PIXEL_ID;

  // Real-User Monitoring (RUM) for Core Web Vitals (LCP, INP, CLS, TTFB)
  // Skipped in local development to avoid flooding the dev server with beacon requests and route compilations
  useReportWebVitals((metric) => {
    if (process.env.NODE_ENV !== 'production') return;
    try {
      const payload = JSON.stringify({
        name: metric.name,
        value: metric.value,
        rating: metric.rating,
        id: metric.id,
        path: typeof window !== 'undefined' ? window.location.pathname : '',
        connection:
          typeof navigator !== 'undefined' && 'connection' in navigator
            ? (navigator as any).connection?.effectiveType
            : 'unknown',
      });

      if (navigator.sendBeacon) {
        navigator.sendBeacon('/api/analytics/vitals', payload);
      } else {
        fetch('/api/analytics/vitals', {
          method: 'POST',
          body: payload,
          headers: { 'Content-Type': 'application/json' },
          keepalive: true,
        }).catch(() => {});
      }
    } catch {
      // Ignore beacon delivery failures
    }
  });

  // Cleanse any legacy service worker or stale caches once per browser session during idle time
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (window.sessionStorage.getItem('hv_sw_cleaned')) return;
      window.sessionStorage.setItem('hv_sw_cleaned', '1');
    } catch {
      // sessionStorage may be unavailable
    }

    const cleanup = () => {
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then((registrations) => {
          for (const registration of registrations) {
            registration.unregister();
          }
        }).catch(() => {});
      }
      if ('caches' in window) {
        caches.keys().then((names) => {
          for (const name of names) {
            caches.delete(name);
          }
        }).catch(() => {});
      }
    };

    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(cleanup, { timeout: 3000 });
    } else {
      setTimeout(cleanup, 1500);
    }
  }, []);

  return (
    <>
      {/* Google Analytics 4 */}
      {gaId && gaId.startsWith('G-') && gaId !== 'G-HORIZONVOYAGES' && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`}
            strategy="afterInteractive"
          />
          <Script id="google-analytics" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${gaId}', {
                page_path: window.location.pathname,
              });
            `}
          </Script>
        </>
      )}

      {/* Facebook Pixel */}
      {fbPixelId && (
        <Script id="fb-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${fbPixelId}');
            fbq('track', 'PageView');
          `}
        </Script>
      )}
    </>
  );
}

export default Analytics;
