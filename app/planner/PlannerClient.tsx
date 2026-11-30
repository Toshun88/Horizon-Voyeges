'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { TripPlan, PlanDiff, PlannerFormInput, RealOption } from '@/lib/ai-planner/schemas';
import { parseNaturalPromptToFormInput, KNOWN_DESTINATIONS } from '@/lib/ai-planner/promptParser';
import { calculateTripBudget } from '@/lib/ai-planner/calculators/budgetCalculator';
import QuickIntakeForm from '@/components/ai-planner/QuickIntakeForm';
import ChatConversationView, { ChatMessageItem } from '@/components/ai-planner/ChatConversationView';
import ItineraryView, { PracticalInfoPanel } from '@/components/ai-planner/ItineraryView';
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
  AlertCircle,
  TrendingDown,
  TrendingUp,
  Bookmark,
  Share2,
  Printer,
  Calendar,
  Plane,
  Wallet,
  Info,
  X,
  Plus,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';
import { useAuthStore } from '@/store/authStore';

const PLANNER_DRAFT_STORAGE_KEY = 'hv_planner_draft_v1';

interface PlannerClientProps {
  initialPlan?: TripPlan | null;
  initialDestination?: string;
  initialDurationDays?: number;
  initialTripId?: string | null;
}

export function PlannerClient({
  initialPlan = null,
  initialDestination = '',
  initialDurationDays = 3,
  initialTripId = null,
}: PlannerClientProps) {
  const router = useRouter();
  const { locale } = useTranslation();
  const isBn = locale === 'bn';
  const { isAuthenticated } = useAuthStore();

  const [plan, setPlan] = useState<TripPlan | null>(initialPlan);
  const [savedTripId, setSavedTripId] = useState<string | null>(null);
  const [history, setHistory] = useState<TripPlan[]>([]);
  const [latestDiff, setLatestDiff] = useState<PlanDiff | null>(null);

  const [activeInputMode, setActiveInputMode] = useState<'form' | 'chat'>('form');
  const [resultTab, setResultTab] = useState<'itinerary' | 'options' | 'budget' | 'tips'>('itinerary');
  const [mobileShowPlanner, setMobileShowPlanner] = useState<boolean>(!initialPlan);

  const [chatMessages, setChatMessages] = useState<ChatMessageItem[]>([
    {
      id: 'msg-welcome',
      role: 'assistant',
      content: isBn
        ? 'হ্যালো! এটি শুধুমাত্র গ্রুপ ও ইউনিভার্সিটি র‍্যাগ ট্যুর প্ল্যানার। কত জন যাচ্ছেন, কোথায়, কত দিন ও জনপ্রতি বাজেট কত লিখুন বা নিচের উদাহরণে ক্লিক করুন।'
        : 'Hi! Welcome to the Group & University Rag Tour Planner. Tell me your group size, destination, days, and per-person budget — or tap a quick example below.',
    },
  ]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [bookingLoadingId, setBookingLoadingId] = useState<string | null>(null);

  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string; showMyTrips?: boolean } | null>(null);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);
  const [currency, setCurrency] = useState<'BDT' | 'USD'>('BDT');

  // Load a saved trip when opened via /planner?tripId=... or restore an unsaved draft after returning from /login
  useEffect(() => {
    if (initialPlan || typeof window === 'undefined') return;

    if (initialTripId) {
      let cancelled = false;
      fetch(`/api/trips/${encodeURIComponent(initialTripId)}`)
        .then((res) => res.json())
        .then((json) => {
          if (cancelled || !json?.success || !json?.trip?.versions?.[0]?.planJson) return;
          const loadedPlan = JSON.parse(json.trip.versions[0].planJson) as TripPlan;
          if (loadedPlan && loadedPlan.days && loadedPlan.budget) {
            setPlan({ ...loadedPlan, id: json.trip.id });
            setSavedTripId(json.trip.id);
            setMobileShowPlanner(false);
          }
        })
        .catch(() => {
          // ignore load errors and let user build a new plan
        });
      return () => {
        cancelled = true;
      };
    }

    if (initialDestination) return;

    try {
      const saved = window.sessionStorage.getItem(PLANNER_DRAFT_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as TripPlan;
        if (parsed && parsed.days && parsed.budget) {
          setPlan(parsed);
          setMobileShowPlanner(false);
        }
      }
    } catch {
      // ignore corrupted storage
    }
  }, [initialPlan, initialTripId, initialDestination]);

  // Keep draft persisted in sessionStorage so login redirect never loses work
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (plan) {
        window.sessionStorage.setItem(PLANNER_DRAFT_STORAGE_KEY, JSON.stringify(plan));
      } else {
        window.sessionStorage.removeItem(PLANNER_DRAFT_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [plan]);

  const showNotice = (type: 'success' | 'error', text: string, showMyTrips = false) => {
    setNotice({ type, text, showMyTrips });
  };

  const appendChatMessage = (role: 'user' | 'assistant', content: string) => {
    setChatMessages((prev) => [
      ...prev,
      { id: `${role}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, role, content },
    ]);
  };

  const redirectToLoginPreservingPlan = () => {
    if (typeof window !== 'undefined' && plan) {
      try {
        window.sessionStorage.setItem(PLANNER_DRAFT_STORAGE_KEY, JSON.stringify(plan));
      } catch {}
    }
    router.push('/login?redirect=/planner');
  };

  const handleFormSubmit = async (input: PlannerFormInput, fromChatPrompt?: string) => {
    setIsGenerating(true);
    setLatestDiff(null);
    setNotice(null);
    try {
      const res = await fetch('/api/planner/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });

      const json = await res.json();
      if (json.success && json.plan) {
        const newPlan = json.plan as TripPlan;
        if (plan) {
          setHistory((prev) => [...prev, plan]);
        }
        setPlan(newPlan);
        setSavedTripId(null);
        setResultTab('itinerary');
        setMobileShowPlanner(false);

        const summaryMsg = isBn
          ? `আপনার "${newPlan.title}" প্রস্তুত! মোট গ্রুপ ফান্ড ৳${newPlan.budget.totalBDT.toLocaleString()} (জনপ্রতি চাঁদা ৳${newPlan.budget.perPersonBDT.toLocaleString()}) এবং ${newPlan.realOptions.length}টি পরিবহন ও হোটেল অপশন পাওয়া গেছে।`
          : `Your "${newPlan.title}" is ready!\n• Per-Person Fee: ৳${newPlan.budget.perPersonBDT.toLocaleString()} / member\n• Total Group Pool: ৳${newPlan.budget.totalBDT.toLocaleString()}\n• Found ${newPlan.realOptions.length} coach, train, and group stay options.\n\nReview each day or ask me to add bonfire nights, games, or lower per-person costs!`;

        if (fromChatPrompt || activeInputMode === 'chat') {
          appendChatMessage('assistant', summaryMsg);
        } else {
          showNotice('success', `Group tour plan for ${newPlan.practicalInfo.destinationName} is ready!`);
        }
      } else {
        const errText = json.error || 'Could not generate itinerary. Please check your inputs and try again.';
        showNotice('error', errText);
        if (fromChatPrompt) {
          appendChatMessage('assistant', `Sorry, I couldn't create that plan: ${errText}`);
        }
      }
    } catch (err) {
      console.error(err);
      const errText = 'Network error while generating your trip. Please try again.';
      showNotice('error', errText);
      if (fromChatPrompt) {
        appendChatMessage('assistant', errText);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRefine = async (instruction: string, alreadyLoggedUserMessage = false) => {
    if (!plan) return;
    if (!alreadyLoggedUserMessage) {
      appendChatMessage('user', instruction);
    }
    setIsGenerating(true);
    setNotice(null);

    try {
      const res = await fetch('/api/planner/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPlan: plan, instruction }),
      });

      const json = await res.json();
      if (json.success && json.plan) {
        const updated = json.plan as TripPlan;
        setHistory((prev) => [...prev, plan]);
        setPlan(updated);
        setSavedTripId(null);
        if (json.diff) {
          setLatestDiff(json.diff);
        }

        const costDelta = json.diff?.costDifferenceBDT || 0;
        const deltaNote =
          costDelta < 0
            ? ` (Saved ৳${Math.abs(costDelta).toLocaleString()} — new total ৳${updated.budget.totalBDT.toLocaleString()})`
            : costDelta > 0
            ? ` (+৳${costDelta.toLocaleString()} — new total ৳${updated.budget.totalBDT.toLocaleString()})`
            : ` (Total: ৳${updated.budget.totalBDT.toLocaleString()})`;

        appendChatMessage('assistant', `${json.assistantReply || 'Plan updated!'}${deltaNote}`);
        setMobileShowPlanner(false);
      } else {
        const errText = json.error || 'Could not update your trip plan.';
        showNotice('error', errText);
        appendChatMessage('assistant', `Sorry, I couldn't apply that change: ${errText}`);
      }
    } catch (err) {
      console.error(err);
      showNotice('error', 'Network error while updating your trip.');
      appendChatMessage('assistant', 'Network error while updating your trip. Please try again.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSendMessage = async (text: string) => {
    appendChatMessage('user', text);
    const lower = text.toLowerCase();

    // Detect if the user is asking for a BRAND NEW destination even when a plan already exists
    const mentionedNewDestination =
      plan &&
      KNOWN_DESTINATIONS.some(
        (d) =>
          d.keywords.some((kw) => lower.includes(kw)) &&
          !plan.practicalInfo.destinationName.toLowerCase().includes(d.canonical.toLowerCase().split(' ')[0])
      );

    if (!plan || mentionedNewDestination || /\b(?:plan\s+(?:a|me)?\s*\d+\s*day|new\s+trip)\b/i.test(lower)) {
      const parsed = parseNaturalPromptToFormInput(text, isBn ? 'bn' : 'en');
      await handleFormSubmit(parsed, text);
      return;
    }

    await handleRefine(text, true);
  };

  // Direct UI day swap (wired to ItineraryView Swap button)
  const handleSwapDays = (dayNumA: number, dayNumB: number) => {
    if (!plan) return;
    const idxA = dayNumA - 1;
    const idxB = dayNumB - 1;
    if (idxA < 0 || idxB < 0 || idxA >= plan.days.length || idxB >= plan.days.length) return;

    const updatedDays = JSON.parse(JSON.stringify(plan.days));
    const tempTheme = updatedDays[idxA].theme;
    const tempSummary = updatedDays[idxA].summary;
    const tempActs = updatedDays[idxA].activities;
    updatedDays[idxA].theme = updatedDays[idxB].theme;
    updatedDays[idxA].summary = updatedDays[idxB].summary;
    updatedDays[idxA].activities = updatedDays[idxB].activities;
    updatedDays[idxB].theme = tempTheme;
    updatedDays[idxB].summary = tempSummary;
    updatedDays[idxB].activities = tempActs;

    setHistory((prev) => [...prev, plan]);
    setPlan({
      ...plan,
      days: updatedDays,
      versionNumber: plan.versionNumber + 1,
      updatedAt: new Date().toISOString(),
    });
    setSavedTripId(null);
    setLatestDiff({
      previousTotalBDT: plan.budget.totalBDT,
      newTotalBDT: plan.budget.totalBDT,
      costDifferenceBDT: 0,
      changedDays: [dayNumA, dayNumB],
      addedActivitiesCount: 0,
      removedActivitiesCount: 0,
      summary: `Swapped Day ${dayNumA} and Day ${dayNumB}.`,
    });
  };

  // Direct UI activity removal (wired to ItineraryView Trash button)
  const handleRemoveActivity = (dayNumber: number, activityId: string) => {
    if (!plan) return;
    const updatedDays = plan.days.map((day) => {
      if (day.dayNumber !== dayNumber) return day;
      const filtered = day.activities.filter((a) => a.id !== activityId);
      return {
        ...day,
        activities: filtered,
        dayBudgetBDT: filtered.reduce((sum, a) => sum + a.approxCostBDT, 0),
      };
    });

    const newBudget = calculateTripBudget({
      days: updatedDays,
      selectedOptions: plan.realOptions,
      travelers: plan.travelers,
      roomSharing: plan.groupSummary?.roomSharing,
      exchangeRateBDTPerUSD: plan.budget.exchangeRateBDTPerUSD,
    });

    setHistory((prev) => [...prev, plan]);
    setPlan({
      ...plan,
      days: updatedDays,
      budget: newBudget,
      versionNumber: plan.versionNumber + 1,
      updatedAt: new Date().toISOString(),
    });
    setSavedTripId(null);
    setLatestDiff({
      previousTotalBDT: plan.budget.totalBDT,
      newTotalBDT: newBudget.totalBDT,
      costDifferenceBDT: newBudget.totalBDT - plan.budget.totalBDT,
      changedDays: [dayNumber],
      addedActivitiesCount: 0,
      removedActivitiesCount: 1,
      summary: `Removed an activity from Day ${dayNumber} and recalculated your budget.`,
    });
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const previousPlan = history[history.length - 1];
    setHistory((prev) => prev.slice(0, prev.length - 1));
    setPlan(previousPlan);
    setLatestDiff(null);
    showNotice('success', 'Restored previous version of your trip plan.');
  };

  // Saves the current plan and returns the real persisted DB tripId
  const handleSaveTrip = async (): Promise<string | null> => {
    if (!plan) return null;

    if (!isAuthenticated) {
      redirectToLoginPreservingPlan();
      return null;
    }

    setIsSaving(true);
    setNotice(null);
    try {
      const res = await fetch('/api/trips', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, status: 'SAVED' }),
      });

      const json = await res.json();
      if (json.success && json.tripId) {
        setSavedTripId(json.tripId);
        setPlan((prev) => (prev ? { ...prev, id: json.tripId } : prev));
        showNotice(
          'success',
          isBn ? 'ট্রিপটি আপনার অ্যাকাউন্টে সেভ হয়েছে!' : 'Trip saved to your My Trips account!',
          true
        );
        return json.tripId;
      } else if (res.status === 401) {
        redirectToLoginPreservingPlan();
        return null;
      } else {
        showNotice('error', json.error || 'Could not save trip. Please try again.');
        return null;
      }
    } catch (err) {
      console.error(err);
      showNotice('error', 'Network error while saving trip.');
      return null;
    } finally {
      setIsSaving(false);
    }
  };

  const handleBookOption = async (option: RealOption) => {
    if (!plan) return;

    if (!isAuthenticated) {
      redirectToLoginPreservingPlan();
      return;
    }

    setBookingLoadingId(option.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/trips/${savedTripId || 'preview'}/book-intent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          option,
          passengersCount: Math.max(1, plan.travelers.adults + plan.travelers.children),
          returnUrl: '/booking',
        }),
      });

      const json = await res.json();
      if (json.success && json.redirectUrl) {
        router.push(json.redirectUrl);
      } else if (res.status === 401) {
        redirectToLoginPreservingPlan();
      } else {
        showNotice('error', json.error || 'Could not start booking for this option.');
      }
    } catch (err) {
      console.error(err);
      showNotice('error', 'Error starting checkout. Please try again.');
    } finally {
      setBookingLoadingId(null);
    }
  };

  // Working PDF / Printable Itinerary export (POSTs current plan JSON — works saved or unsaved!)
  const handleExportPdf = async () => {
    if (!plan || isExporting) return;
    setIsExporting(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/trips/${savedTripId || 'preview'}/export`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan, language: isBn ? 'bn' : 'en' }),
      });

      if (!res.ok) {
        showNotice('error', 'Could not generate printable itinerary.');
        return;
      }

      const html = await res.text();
      const printWindow = window.open('', '_blank');
      if (printWindow) {
        printWindow.document.open();
        printWindow.document.write(html);
        printWindow.document.close();
      } else {
        // Fallback if pop-ups are blocked: download clean HTML file
        const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `horizon-itinerary-${plan.id}.html`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error(err);
      showNotice('error', 'Error exporting printable itinerary.');
    } finally {
      setIsExporting(false);
    }
  };

  const currentStep = !plan ? 1 : savedTripId ? 3 : 2;

  return (
    <div className="min-h-screen bg-slate-50 py-5 sm:py-8 px-3 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-5">
        {/* Clear Top Hero + 3-Step Guide */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-brand-navy flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-brand-orange" />
              <span>{isBn ? 'এআই গ্রুপ ও র‍্যাগ ট্যুর প্ল্যানার' : 'AI Group & Rag Tour Planner'}</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {isBn
                ? 'বিশ্ববিদ্যালয়ের র‍্যাগ ট্যুর, স্টাডি ট্যুর বা গ্রুপ ভ্রমণের সম্পূর্ণ রুটিন ও জনপ্রতি চাঁদার হিসাব তৈরি করুন ৩টি সহজ ধাপে।'
                : 'Plan University Rag Tours, Batch Excursions, and Group Trips with per-person contribution math in 3 simple steps.'}
            </p>
          </div>

          {/* 3-Step Visual Progress */}
          <div className="flex items-center gap-2 text-xs overflow-x-auto no-scrollbar">
            {[
              { step: 1, label: isBn ? '১. গ্রুপের তথ্য' : '1. Group Details' },
              { step: 2, label: isBn ? '২. প্ল্যান ও চাঁদা' : '2. Schedule & Fee' },
              { step: 3, label: isBn ? '৩. সেভ / শেয়ার' : '3. Save or Share' },
            ].map((s, idx) => {
              const isActive = currentStep === s.step;
              const isDone = currentStep > s.step;
              return (
                <React.Fragment key={s.step}>
                  <span
                    className={`px-3 py-1.5 rounded-full font-bold whitespace-nowrap transition-all ${
                      isDone
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : isActive
                        ? 'bg-brand-navy text-white shadow-xs'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {isDone ? '✓ ' : ''}
                    {s.label}
                  </span>
                  {idx < 2 && <span className="text-slate-300 font-bold">→</span>}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Inline Toast / Alert Banner (Zero browser alert() popups) */}
        {notice && (
          <div
            className={`rounded-xl p-3.5 text-xs font-semibold flex items-center justify-between gap-3 border animate-in fade-in ${
              notice.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            <div className="flex items-center gap-2 flex-wrap">
              {notice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span>{notice.text}</span>
              {notice.showMyTrips && (
                <Link href="/account" className="underline font-bold text-brand-navy ml-1">
                  {isBn ? 'আমার ট্রিপস দেখুন →' : 'View in My Trips →'}
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="p-1 rounded hover:bg-black/5 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Mobile Toggle between "Plan / Chat" and "View Result" (Only shown once a plan exists) */}
        {plan && (
          <div className="lg:hidden flex items-center gap-2 bg-white rounded-2xl p-1.5 border border-slate-200 shadow-xs">
            <button
              type="button"
              onClick={() => setMobileShowPlanner(false)}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                !mobileShowPlanner ? 'bg-brand-navy text-white' : 'text-slate-600'
              }`}
            >
              {isBn ? 'আমার ট্রিপ প্ল্যান দেখুন' : 'View My Trip Plan'}
            </button>
            <button
              type="button"
              onClick={() => setMobileShowPlanner(true)}
              className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                mobileShowPlanner ? 'bg-brand-navy text-white' : 'text-slate-600'
              }`}
            >
              {isBn ? 'পরিবর্তন / এআই চ্যাট' : 'Edit Form / AI Chat'}
            </button>
          </div>
        )}

        {/* Main Two-Column Responsive Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Simple Form or Chat Mode (ALWAYS visible on mobile when no plan exists!) */}
          <div
            className={`lg:col-span-5 space-y-4 ${
              !plan || mobileShowPlanner ? 'block' : 'hidden lg:block'
            }`}
          >
            {/* Mode Switcher */}
            <div className="bg-white rounded-2xl border border-slate-200 p-1.5 flex items-center shadow-2xs">
              <button
                type="button"
                onClick={() => setActiveInputMode('form')}
                className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeInputMode === 'form'
                    ? 'bg-brand-navy text-white shadow-xs'
                    : 'text-slate-600 hover:text-brand-navy'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>{isBn ? 'সহজ ফর্ম' : 'Quick Form'}</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveInputMode('chat')}
                className={`flex-1 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                  activeInputMode === 'chat'
                    ? 'bg-brand-navy text-white shadow-xs'
                    : 'text-slate-600 hover:text-brand-navy'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>{isBn ? 'এআই চ্যাট' : 'Chat with AI'}</span>
              </button>
            </div>

            {activeInputMode === 'form' ? (
              <QuickIntakeForm
                onSubmit={(input) => handleFormSubmit(input)}
                isLoading={isGenerating}
                initialDestination={initialDestination}
                initialDurationDays={initialDurationDays}
                onSuggestDestinationClick={() => setIsSuggestOpen(true)}
              />
            ) : (
              <ChatConversationView
                messages={chatMessages}
                onSendMessage={handleSendMessage}
                onRefinePlan={(instruction) => handleRefine(instruction)}
                isSending={isGenerating}
                hasActivePlan={!!plan}
              />
            )}
          </div>

          {/* Right Column: Clean Tabbed Results Panel */}
          <div
            className={`lg:col-span-7 space-y-4 ${
              plan && !mobileShowPlanner ? 'block' : 'hidden lg:block'
            }`}
          >
            {isGenerating && !plan ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center space-y-4 shadow-xs">
                <div className="w-14 h-14 rounded-full bg-amber-50 text-brand-orange flex items-center justify-center mx-auto animate-pulse">
                  <Sparkles className="w-7 h-7" />
                </div>
                <h3 className="text-lg font-black text-brand-navy">
                  {isBn ? 'আপনার ট্রিপ প্ল্যান তৈরি হচ্ছে...' : 'Building Your Trip Plan...'}
                </h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  {isBn
                    ? 'আমরা লাইভ ফ্লাইট, হোটেল, রুট এবং বাজেট যাচাই করে আপনার রুটিন সাজাচ্ছি।'
                    : 'Checking live flights, hotels, transport, and calculating your day-by-day budget.'}
                </p>
                <div className="max-w-md mx-auto space-y-2 pt-2">
                  <div className="h-3 bg-slate-100 rounded-full animate-pulse" />
                  <div className="h-3 bg-slate-100 rounded-full w-4/5 mx-auto animate-pulse" />
                </div>
              </div>
            ) : !plan ? (
              <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-10 text-center shadow-xs space-y-5">
                <div className="w-14 h-14 rounded-full bg-brand-orange/10 text-brand-orange flex items-center justify-center mx-auto">
                  <Sparkles className="w-7 h-7" />
                </div>
                <div className="space-y-1.5">
                  <h2 className="text-xl font-black text-brand-navy">
                    {isBn ? 'আপনার গ্রুপ ও র‍্যাগ ট্যুর প্ল্যান এখানে দেখা যাবে' : 'Your Group Tour Plan Will Appear Here'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
                    {isBn
                      ? 'বাম পাশ থেকে সদস্য সংখ্যা, গন্তব্য ও জনপ্রতি বাজেট দিয়ে প্ল্যান তৈরি করুন — অথবা নিচের যেকোনো একটি জনপ্রিয় ইউনিভার্সিটি র‍্যাগ/গ্রুপ ট্যুর দিয়ে শুরু করুন।'
                      : 'Enter your batch/group size, destination, and per-person fee on the left (or use AI Chat), and get a complete schedule, coach & room options, and per-head budget.'}
                  </p>
                </div>

                {/* Instant 1-Click University Rag & Group Tour Starters */}
                <div className="pt-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2.5">
                    {isBn ? 'অথবা ১ ক্লিকে জনপ্রিয় র‍্যাগ / গ্রুপ ট্যুর শুরু করুন:' : 'Or Try a Group / Rag Tour Template in 1 Click:'}
                  </span>
                  <div className="flex flex-wrap justify-center gap-2">
                    {[
                      { label: "🎓 Cox's Bazar Rag Tour (40 Students)", prompt: "40 students University Rag Tour to Cox's Bazar for 3 days under 5,500 per person from Dhaka" },
                      { label: '⛰️ Sajek Batch Excursion (30 Friends)', prompt: '30 friends batch tour to Sajek Valley for 3 days by bus from Dhaka' },
                      { label: '📚 Sylhet Dept. Study Tour (45 Students)', prompt: '45 students Dept Study Tour to Sylhet & Sreemangal for 3 days by train' },
                      { label: '🚢 Sundarbans Ship Cruise (30 Members)', prompt: '30 members Sundarbans group cruise for 3 days from Khulna' },
                    ].map((starter) => (
                      <button
                        key={starter.label}
                        type="button"
                        onClick={() => handleFormSubmit(parseNaturalPromptToFormInput(starter.prompt, isBn ? 'bn' : 'en'))}
                        className="px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 hover:border-brand-orange text-xs font-bold text-brand-navy transition-all cursor-pointer"
                      >
                        {starter.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <>
                {/* Compact Trip Summary Card & Actions */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap text-[11px] font-bold text-slate-500">
                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-brand-navy">
                          {plan.durationDays} {isBn ? 'দিন' : 'Days'} / {plan.durationNights}{' '}
                          {isBn ? 'রাত' : 'Nights'}
                        </span>
                        <span>•</span>
                        <span>v{plan.versionNumber}</span>
                        {savedTripId && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                            ✓ {isBn ? 'সেভ করা হয়েছে' : 'Saved'}
                          </span>
                        )}
                      </div>
                      <h2 className="text-lg sm:text-xl font-black text-brand-navy leading-snug">
                        {plan.title}
                      </h2>
                      <p className="text-xs text-slate-500">{plan.destinationSummary}</p>
                    </div>

                    <div className="bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 text-right shrink-0">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        {isBn ? 'জনপ্রতি চাঁদা (Est.)' : 'Est. Per Person'}
                      </span>
                      <span className="text-lg font-black text-brand-orange">
                        ৳{plan.budget.perPersonBDT.toLocaleString()}
                      </span>
                      <span className="text-[10px] text-slate-500 block">
                        Total Pool: ৳{plan.budget.totalBDT.toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Action Buttons Row */}
                  <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-slate-100">
                    <button
                      type="button"
                      onClick={() => handleSaveTrip()}
                      disabled={isSaving}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Bookmark className="w-3.5 h-3.5" />
                      <span>
                        {isSaving
                          ? isBn
                            ? 'সেভ হচ্ছে...'
                            : 'Saving...'
                          : savedTripId
                          ? isBn
                            ? 'পুনরায় সেভ করুন'
                            : 'Saved (Update)'
                          : isBn
                          ? 'ট্রিপ সেভ করুন'
                          : 'Save Trip'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setIsShareOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:border-brand-navy bg-white text-slate-700 text-xs font-bold transition-all cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-brand-teal" />
                      <span>{isBn ? 'শেয়ার' : 'Share'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleExportPdf}
                      disabled={isExporting}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:border-brand-navy bg-white text-slate-700 text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
                    >
                      <Printer className="w-3.5 h-3.5 text-brand-orange" />
                      <span>{isExporting ? 'Preparing...' : isBn ? 'প্রিন্ট / PDF' : 'Print / PDF'}</span>
                    </button>

                    {history.length > 0 && (
                      <button
                        type="button"
                        onClick={handleUndo}
                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:border-brand-navy bg-white text-slate-700 text-xs font-bold transition-all cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{isBn ? 'পূর্বাবস্থায়' : 'Undo'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setPlan(null);
                        setSavedTripId(null);
                        setHistory([]);
                        setLatestDiff(null);
                        setMobileShowPlanner(true);
                      }}
                      className="ml-auto inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-brand-navy hover:bg-slate-100 transition-all cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>{isBn ? 'নতুন প্ল্যান' : 'New Plan'}</span>
                    </button>
                  </div>
                </div>

                {/* Change Diff Banner (when refined/edited) */}
                {latestDiff && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 flex items-center justify-between gap-3 animate-in fade-in">
                    <div className="flex items-center gap-2.5 text-xs">
                      <div className="p-1.5 rounded-lg bg-emerald-600 text-white shrink-0">
                        {latestDiff.costDifferenceBDT <= 0 ? (
                          <TrendingDown className="w-4 h-4" />
                        ) : (
                          <TrendingUp className="w-4 h-4" />
                        )}
                      </div>
                      <div>
                        <span className="font-bold text-slate-900 block">{latestDiff.summary}</span>
                        <span className="text-[11px] text-slate-600">
                          Previous: ৳{latestDiff.previousTotalBDT.toLocaleString()} → New: ৳
                          {latestDiff.newTotalBDT.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    {history.length > 0 && (
                      <button
                        type="button"
                        onClick={handleUndo}
                        className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-bold text-slate-700 hover:bg-slate-50 shrink-0 cursor-pointer"
                      >
                        Undo
                      </button>
                    )}
                  </div>
                )}

                {/* Clean 4-Tab Result Navigation */}
                <div className="bg-white rounded-2xl border border-slate-200 p-1.5 grid grid-cols-2 sm:grid-cols-4 gap-1.5 shadow-2xs">
                  {[
                    {
                      id: 'itinerary' as const,
                      label: isBn ? 'দিনভিত্তিক সূচি' : 'Day-by-Day',
                      icon: Calendar,
                    },
                    {
                      id: 'options' as const,
                      label: `${isBn ? 'বুকিং' : 'Book Options'} (${plan.realOptions.length})`,
                      icon: Plane,
                    },
                    {
                      id: 'budget' as const,
                      label: isBn ? 'গ্রুপ বাজেট ও চাঁদা' : 'Group Budget',
                      icon: Wallet,
                    },
                    {
                      id: 'tips' as const,
                      label: isBn ? 'টিপস ও চেকলিস্ট' : 'Organizer Tips',
                      icon: Info,
                    },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = resultTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setResultTab(tab.id)}
                        className={`py-2.5 px-2 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                          active
                            ? 'bg-brand-navy text-white shadow-xs'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-brand-navy'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Active Tab Content */}
                {resultTab === 'itinerary' && (
                  <ItineraryView
                    plan={plan}
                    onSwapDays={handleSwapDays}
                    onRemoveActivity={handleRemoveActivity}
                    onQuickRefine={(cmd) => handleRefine(cmd)}
                    isRefining={isGenerating}
                    showPracticalInfo={false}
                  />
                )}

                {resultTab === 'options' && (
                  <LiveOptionsPanel
                    options={plan.realOptions}
                    tripId={savedTripId || plan.id}
                    onBookOption={handleBookOption}
                    bookingLoadingId={bookingLoadingId}
                  />
                )}

                {resultTab === 'budget' && (
                  <BudgetPanel
                    budget={plan.budget}
                    travelers={plan.travelers}
                    groupSummary={plan.groupSummary}
                    currency={currency}
                    onToggleCurrency={() => setCurrency((c) => (c === 'BDT' ? 'USD' : 'BDT'))}
                  />
                )}

                {resultTab === 'tips' && <PracticalInfoPanel plan={plan} />}
              </>
            )}
          </div>
        </div>
      </div>

      {/* Share Modal (Auto-saves unsaved plans cleanly!) */}
      {plan && (
        <ShareModal
          tripId={savedTripId || plan.id}
          isOpen={isShareOpen}
          onClose={() => setIsShareOpen(false)}
          isAuthenticated={isAuthenticated}
          onRequireLogin={redirectToLoginPreservingPlan}
          onEnsureSaved={handleSaveTrip}
        />
      )}

      {/* Destination Suggestions Modal */}
      <DestinationSuggestionsModal
        isOpen={isSuggestOpen}
        onClose={() => setIsSuggestOpen(false)}
        onSelectDestination={(destName) => {
          handleFormSubmit(
            parseNaturalPromptToFormInput(
              `40 students University Rag Tour to ${destName} for 3 days`,
              isBn ? 'bn' : 'en'
            )
          );
        }}
      />
    </div>
  );
}

export default PlannerClient;
