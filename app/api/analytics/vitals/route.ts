import { NextResponse } from 'next/server';

interface WebVitalMetric {
  name: 'CLS' | 'FCP' | 'FID' | 'INP' | 'LCP' | 'TTFB';
  value: number;
  rating?: 'good' | 'needs-improvement' | 'poor';
  id?: string;
  path?: string;
  connection?: string;
}

// In-memory buffer for aggregated RUM stats (can be scraped or viewed by admin)
const vitalsBuffer: Array<WebVitalMetric & { timestamp: number }> = [];
const MAX_BUFFER = 500;

export async function POST(request: Request) {
  try {
    const metric: WebVitalMetric = await request.json();

    if (!metric || !metric.name || typeof metric.value !== 'number') {
      return NextResponse.json({ success: false, error: 'Invalid metric payload' }, { status: 400 });
    }

    // Keep ring buffer of last 500 metrics for dev & admin diagnostics
    if (vitalsBuffer.length >= MAX_BUFFER) {
      vitalsBuffer.shift();
    }
    vitalsBuffer.push({
      ...metric,
      timestamp: Date.now(),
    });

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

export async function GET() {
  try {
    const summary: Record<string, { count: number; avg: number; p75: number }> = {};

    for (const item of vitalsBuffer) {
      if (!summary[item.name]) {
        const items = vitalsBuffer.filter((v) => v.name === item.name).map((v) => v.value);
        items.sort((a, b) => a - b);
        const avg = items.reduce((sum, v) => sum + v, 0) / items.length;
        const p75 = items[Math.floor(items.length * 0.75)] || avg;
        summary[item.name] = {
          count: items.length,
          avg: Math.round(avg * 100) / 100,
          p75: Math.round(p75 * 100) / 100,
        };
      }
    }

    return NextResponse.json({
      success: true,
      totalSamples: vitalsBuffer.length,
      summary,
      recent: vitalsBuffer.slice(-20),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Failed to retrieve vitals' }, { status: 500 });
  }
}
