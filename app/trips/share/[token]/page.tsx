import React from 'react';
import prisma from '@/lib/prisma';
import crypto from 'crypto';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import ItineraryView from '@/components/ai-planner/ItineraryView';
import BudgetPanel from '@/components/ai-planner/BudgetPanel';
import { Sparkles, ArrowRight, ShieldCheck } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Shared Travel Itinerary | Horizon Voyages AI Planner',
  description: 'View an AI-generated, verified travel itinerary shared from Horizon Voyages.',
};

export default async function SharedTripPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  if (!token || token.length < 16) {
    notFound();
  }

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

  const trip = await prisma.trip.findFirst({
    where: {
      shareTokenHash: tokenHash,
      shareExpiresAt: { gt: new Date() },
    },
    include: {
      versions: { orderBy: { versionNumber: 'desc' }, take: 1 },
      options: true,
    },
  });

  if (!trip || !trip.versions[0]) {
    notFound();
  }

  const plan = JSON.parse(trip.versions[0].planJson);

  return (
    <div className="min-h-screen bg-slate-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Banner */}
        <div className="bg-gradient-to-r from-[#0B2545] to-[#134074] rounded-2xl p-6 text-white shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-brand-orange">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Shared Private Travel Plan</span>
            </span>
            <h1 className="text-2xl font-black">{trip.title}</h1>
            <p className="text-xs text-slate-200">
              Shared by a fellow traveler. Grounded in Horizon Voyages verified inventory.
            </p>
          </div>

          <Link
            href="/planner"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-orange hover:bg-amber-500 text-brand-navy font-bold text-xs shadow-sm transition-all whitespace-nowrap"
          >
            <Sparkles className="w-4 h-4 fill-current" />
            <span>Plan My Own Trip</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <ItineraryView
          plan={plan}
          onExportPdf={() => {}}
          onShareTrip={() => {}}
          onSaveTrip={() => {}}
        />

        <BudgetPanel
          budget={plan.budget}
          travelers={plan.travelers}
          currency="BDT"
          onToggleCurrency={() => {}}
        />
      </div>
    </div>
  );
}
