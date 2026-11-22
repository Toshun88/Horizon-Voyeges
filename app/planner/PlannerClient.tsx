'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { TripPlan, PlanDiff, PlannerFormInput, RealOption } from '@/lib/ai-planner/schemas';
import QuickIntakeForm from '@/components/ai-planner/QuickIntakeForm';
import ChatConversationView from '@/components/ai-planner/ChatConversationView';
import ItineraryView from '@/components/ai-planner/ItineraryView';
import LiveOptionsPanel from '@/components/ai-planner/LiveOptionsPanel';
import BudgetPanel from '@/components/ai-planner/BudgetPanel';
import ShareModal from '@/components/ai-planner/ShareModal';
import DestinationSuggestionsModal from '@/components/ai-planner/DestinationSuggestionsModal';
import {
  Sparkles,
  MessageSquare,
  FileText,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  Layers,
  ArrowRight,
  TrendingDown,
  TrendingUp,
  Bookmark,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { useAuthStore } from '@/store/authStore';

interface PlannerClientProps {
  initialPlan?: TripPlan | null;
  initialDestination?: string;
  initialDurationDays?: number;
}

export function PlannerClient({
  initialPlan = null,
  initialDestination = '',
  initialDurationDays = 3,
}: PlannerClientProps) {
  const router = useRouter();
  const { locale } = useTranslation();
  const isBn = locale === 'bn';
  const { isAuthenticated } = useAuthStore();

  const [plan, setPlan] = useState<TripPlan | null>(initialPlan);
  const [history, setHistory] = useState<TripPlan[]>([]);
  const [latestDiff, setLatestDiff] = useState<PlanDiff | null>(null);

  const [activeInputMode, setActiveInputMode] = useState<'form' | 'chat'>('form');
  const [mobileTab, setMobileTab] = useState<'chat' | 'itinerary' | 'options' | 'budget'>('itinerary');

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessMsg, setSaveSuccessMsg] = useState<string | null>(null);
  const [bookingLoadingId, setBookingLoadingId] = useState<string | null>(null);

  // Modals
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);

  // Currency
  const [currency, setCurrency] = useState<'BDT' | 'USD'>('BDT');

  const handleFormSubmit = async (input: PlannerFormInput) => {
    setIsGenerating(true);
    setLatestDiff(null);
    try {
      const res = await fetch('/api/planner/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });

      const json = await res.json();
      if (json.success && json.plan) {
        if (plan) {
          setHistory((prev) => [...prev, plan]);
        }
        setPlan(json.plan);
        setMobileTab('itinerary');
      } else {
        alert(json.error || 'Failed to generate itinerary. Please try again.');
      }
    } catch (err: any) {
      console.error(err);
      alert('Network or server error while generating trip.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendMessage = async (text: string) => {
    // If no plan yet, generate a plan from the text destination
    if (!plan) {
      await handleFormSubmit({
        destination: text,
        origin: 'Dhaka',
        durationDays: 3,
        travelers: { adults: 2, children: 0, infants: 0 },
        budgetMinBDT: 15000,
        budgetMaxBDT: 35000,
        tripType: 'leisure',
        pace: 'moderate',
        interests: ['sightseeing', 'culture'],
        preferredTransport: 'any',
        hotelStarLevel: 'any',
        dietaryNeeds: 'Halal food',
        accessibilityNeeds: '',
        currency: 'BDT',
        language: isBn ? 'bn' : 'en',
      });
      return;
    }

    // Otherwise treat as a conversational refinement
    await handleRefine(text);
  };

  const handleRefine = async (instruction: string) => {
    if (!plan) return;
    setIsGenerating(true);
    try {
      const res = await fetch('/api/planner/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPlan: plan, instruction }),
      });

      const json = await res.json();
      if (json.success && json.plan) {
        setHistory((prev) => [...prev, plan]);
        setPlan(json.plan);
        if (json.diff) {
          setLatestDiff(json.diff);
        }
      } else {
        alert(json.error || 'Failed to refine trip.');
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previousPlan = history[history.length - 1];
    setHistory((prev) => prev.slice(0, prev.length - 1));
    setPlan(previousPlan);
    setLatestDiff(null);
  };

  const handleSaveTrip = async () => {
    if (!plan) return;

    if (!isAuthenticated) {
      // Direct redirect to login with intention return
      router.push(`/login?returnUrl=/planner`);
      return;
    }

    setIsSaving(true);
    setSaveSuccessMsg(null);
    try {
      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, status: 'SAVED' }),
      });

      const json = await res.json();
      if (json.success) {
        setSaveSuccessMsg(json.message || 'Trip successfully saved to My Trips!');
        setTimeout(() => setSaveSuccessMsg(null), 4000);
      } else if (res.status === 401) {
        router.push(`/login?returnUrl=/planner`);
      } else {
        alert(json.error || 'Failed to save trip.');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleBookOption = async (option: RealOption) => {
    if (!plan) return;

    if (!isAuthenticated) {
      router.push(`/login?returnUrl=/planner`);
      return;
    }

    setBookingLoadingId(option.id);
    try {
      const res = await fetch(`/api/trips/${plan.id}/book-intent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          option,
          passengersCount: plan.travelers.adults,
          returnUrl: '/booking',
        }),
      });

      const json = await res.json();
      if (json.success && json.redirectUrl) {
        router.push(json.redirectUrl);
      } else if (res.status === 401) {
        router.push(`/login?returnUrl=/planner`);
      } else {
        alert(json.error || 'Booking failed to initialize.');
      }
    } catch (err) {
      console.error(err);
      alert('Error initiating booking.');
    } finally {
      setBookingLoadingId(null);
    }
  };

  const handleExportPdf = () => {
    if (!plan) return;
    window.open(`/api/trips/${plan.id}/export`, '_blank');
  };

  return (
    <div className="min-h-screen bg-slate-50 py-6 sm:py-8 px-3 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        <h1 className="sr-only">{isBn ? 'এআই ভ্রমণ পরিকল্পনা' : 'AI Travel Planner'}</h1>
        {/* Mobile Tabs Bar (Visible on mobile/tablet) */}
        <div className="lg:hidden flex items-center justify-between bg-white rounded-2xl p-1.5 border border-slate-200 shadow-xs">
          {[
            { id: 'itinerary', label: isBn ? 'সূচি' : 'Itinerary' },
            { id: 'chat', label: isBn ? 'চ্যাট ও ফর্ম' : 'Chat & Form' },
            { id: 'options', label: isBn ? 'বুকিং অপশন' : 'Options' },
            { id: 'budget', label: isBn ? 'বাজেট' : 'Budget' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setMobileTab(tab.id as any)}
              className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${
                mobileTab === tab.id
                  ? 'bg-brand-navy text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Diff Banner if refined */}
        {latestDiff && (
          <div className="bg-gradient-to-r from-emerald-500/10 via-teal-500/10 to-indigo-500/10 border border-emerald-300 rounded-2xl p-4 flex items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-500 text-white shrink-0">
                {latestDiff.costDifferenceBDT < 0 ? <TrendingDown className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
              </div>
              <div className="space-y-0.5 text-xs">
                <span className="font-bold text-slate-900">{latestDiff.summary}</span>
                <p className="text-slate-500">
                  Previous: ৳{latestDiff.previousTotalBDT.toLocaleString()} &bull; New Total: ৳{latestDiff.newTotalBDT.toLocaleString()}
                </p>
              </div>
            </div>

            {history.length > 0 && (
              <button
                onClick={handleUndo}
                className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 flex items-center gap-1.5 shrink-0 shadow-2xs cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isBn ? 'পূর্বাবস্থায় ফেরান' : 'Undo'}</span>
              </button>
            )}
          </div>
        )}

        {/* Save Confirmation Toast */}
        {saveSuccessMsg && (
          <div className="bg-emerald-50 border border-emerald-300 rounded-xl p-3 text-xs text-emerald-800 font-bold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{saveSuccessMsg}</span>
          </div>
        )}

        {/* Desktop Two-Pane Grid / Responsive Mobile View */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Input Modes (Chat or Quick Intake Form) */}
          <div
            className={`lg:col-span-5 space-y-4 ${
              mobileTab === 'chat' ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* Mode Switcher */}
            <div className="bg-white rounded-2xl border border-slate-200 p-1.5 flex items-center shadow-2xs">
              <button
                onClick={() => setActiveInputMode('form')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeInputMode === 'form'
                    ? 'bg-brand-navy text-white shadow-2xs'
                    : 'text-slate-600 hover:text-brand-navy'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{isBn ? 'ফর্ম মোড' : 'Quick Form'}</span>
              </button>
              <button
                onClick={() => setActiveInputMode('chat')}
                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeInputMode === 'chat'
                    ? 'bg-brand-navy text-white shadow-2xs'
                    : 'text-slate-600 hover:text-brand-navy'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{isBn ? 'এআই চ্যাট' : 'AI Chat Mode'}</span>
              </button>
            </div>

            {activeInputMode === 'form' ? (
              <QuickIntakeForm
                onSubmit={handleFormSubmit}
                isLoading={isGenerating}
                initialDestination={initialDestination}
                initialDurationDays={initialDurationDays}
                onSuggestDestinationClick={() => setIsSuggestOpen(true)}
              />
            ) : (
              <ChatConversationView
                onSendMessage={handleSendMessage}
                onRefinePlan={handleRefine}
                isSending={isGenerating}
                hasActivePlan={!!plan}
              />
            )}
          </div>

          {/* Right Column: Structured Output, Live Inventory Options & Budget */}
          <div className="lg:col-span-7 space-y-6">
            {!plan ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center shadow-xs space-y-4">
                <div className="w-14 h-14 rounded-full bg-brand-orange/10 text-brand-orange flex items-center justify-center mx-auto">
                  <Sparkles className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-xl font-black text-brand-navy">
                    {isBn ? 'আপনার এআই ভ্রমণ পরিকল্পনা তৈরি করুন' : 'Your Grounded Itinerary Awaits'}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto">
                    {isBn
                      ? 'বাম পাশের ফর্মটি পূরণ করুন বা চ্যাট শুরু করুন। এআই স্বয়ংক্রিয়ভাবে ফ্লাইট, হোটেল ও বাজেট সংযুক্ত করে সম্পূর্ণ রুটিন উপস্থাপন করবে।'
                      : 'Fill in the intake form or start a conversation. Real inventory options, schedules, and deterministic budgets will appear here.'}
                  </p>
                </div>
              </div>
            ) : (
              <>
                {/* Itinerary Tab */}
                <div className={mobileTab === 'itinerary' ? 'block' : 'hidden lg:block'}>
                  <ItineraryView
                    plan={plan}
                    onExportPdf={handleExportPdf}
                    onShareTrip={() => setIsShareOpen(true)}
                    onSaveTrip={handleSaveTrip}
                    isSaving={isSaving}
                  />
                </div>

                {/* Real Inventory Options Tab */}
                <div className={mobileTab === 'options' ? 'block' : 'hidden lg:block'}>
                  <LiveOptionsPanel
                    options={plan.realOptions}
                    tripId={plan.id}
                    onBookOption={handleBookOption}
                    bookingLoadingId={bookingLoadingId}
                  />
                </div>

                {/* Budget Panel Tab */}
                <div className={mobileTab === 'budget' ? 'block' : 'hidden lg:block'}>
                  <BudgetPanel
                    budget={plan.budget}
                    travelers={plan.travelers}
                    currency={currency}
                    onToggleCurrency={() => setCurrency((c) => (c === 'BDT' ? 'USD' : 'BDT'))}
                  />
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Share Modal */}
      {plan && (
        <ShareModal
          tripId={plan.id}
          isOpen={isShareOpen}
          onClose={() => setIsShareOpen(false)}
        />
      )}

      {/* Destination Suggestions Modal */}
      <DestinationSuggestionsModal
        isOpen={isSuggestOpen}
        onClose={() => setIsSuggestOpen(false)}
        onSelectDestination={(destName) => {
          handleFormSubmit({
            destination: destName,
            origin: 'Dhaka',
            durationDays: 3,
            travelers: { adults: 2, children: 0, infants: 0 },
            budgetMinBDT: 15000,
            budgetMaxBDT: 35000,
            tripType: 'leisure',
            pace: 'moderate',
            interests: ['sightseeing', 'culture'],
            preferredTransport: 'any',
            hotelStarLevel: 'any',
            dietaryNeeds: 'Halal dining',
            accessibilityNeeds: '',
            currency: 'BDT',
            language: isBn ? 'bn' : 'en',
          });
        }}
      />
    </div>
  );
}

export default PlannerClient;
