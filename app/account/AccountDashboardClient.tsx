'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  Briefcase,
  Users,
  Heart,
  Tag,
  CreditCard,
  LogOut,
  Printer,
  XCircle,
  CheckCircle,
  AlertCircle,
  Clock,
  ShieldCheck,
  Bell,
  Lock,
  Smartphone,
  Download,
  Trash2,
  Plus,
  Eye,
  Award,
  Share2,
  RotateCcw,
  Sparkles,
  Copy,
  ArrowRight,
} from 'lucide-react';
import { useAuthStore, UserProfile } from '@/store/authStore';
import { useTranslation } from '@/lib/translations';
import { formatPrice } from '@/lib/utils';
import { ETicketModal } from '@/components/booking/ETicketModal';

export function AccountDashboardClient({
  initialBookings,
  initialServerUser,
}: {
  initialBookings: any[];
  initialServerUser?: UserProfile | null;
}) {
  const router = useRouter();
  const [selectedBookingForTicket, setSelectedBookingForTicket] = useState<any | null>(null);
  const {
    user: storeUser,
    login,
    logout,
    wishlist,
    toggleWishlist,
    unlinkedGuestBookingsCount,
    setUnlinkedGuestBookingsCount,
  } = useAuthStore();
  const { currency, locale } = useTranslation();
  const isBn = locale === 'bn';

  const currentUser = storeUser || initialServerUser;

  const [activeTab, setActiveTab] = useState<
    | 'bookings'
    | 'trips'
    | 'travelers'
    | 'wishlist'
    | 'invoices'
    | 'profile'
    | 'security'
    | 'privacy'
    | 'coupons'
  >('bookings');

  const [bookingFilter, setBookingFilter] = useState<'ALL' | 'CONFIRMED' | 'PENDING' | 'CANCELLED'>('ALL');
  const [bookingsList, setBookingsList] = useState<any[]>(initialBookings || []);

  // Saved Travelers state
  const [travelers, setTravelers] = useState<any[]>([]);
  const [showAddTraveler, setShowAddTraveler] = useState(false);
  const [trFirstName, setTrFirstName] = useState('');
  const [trLastName, setTrLastName] = useState('');
  const [trDob, setTrDob] = useState('1995-05-15');
  const [trIdType, setTrIdType] = useState<'NID' | 'PASSPORT' | 'BIRTH_REGISTRATION'>('NID');
  const [trIdNumber, setTrIdNumber] = useState('');
  const [trPassportExpiry, setTrPassportExpiry] = useState('2030-12-31');
  const [trRelationship, setTrRelationship] = useState<'SELF' | 'SPOUSE' | 'CHILD' | 'PARENT' | 'OTHER'>('SELF');
  const [revealedIds, setRevealedIds] = useState<Record<string, string>>({});
  const [reauthPassword, setReauthPassword] = useState('');
  const [reauthTargetId, setReauthTargetId] = useState<string | null>(null);

  // Guest Booking Merge state
  const [mergeOtpSent, setMergeOtpSent] = useState(false);
  const [mergeOtp, setMergeOtp] = useState('');
  const [mergeMessage, setMergeMessage] = useState('');

  // Profile & Notification Preferences
  const [profileName, setProfileName] = useState(currentUser?.name || '');
  const [notifPref, setNotifPref] = useState<any>({
    bookingUpdatesEmail: true,
    bookingUpdatesSms: true,
    bookingUpdatesWhatsapp: true,
    tripRemindersEmail: true,
    tripRemindersSms: true,
    offersEmail: false,
    newsletterEmail: false,
  });
  const [priceAlerts, setPriceAlerts] = useState<any[]>([]);
  const [consents, setConsents] = useState<any[]>([]);
  const [coupons, setCoupons] = useState<any[]>([]);

  // Security & Sessions
  const [sessions, setSessions] = useState<any[]>([]);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [totpSetup, setTotpSetup] = useState<{ secret: string; uri: string } | null>(null);
  const [totpVerifyCode, setTotpVerifyCode] = useState('');
  const [recoveryCodesOnce, setRecoveryCodesOnce] = useState<string[] | null>(null);

  // Privacy & Account Deletion
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Saved AI Trips State
  const [savedTrips, setSavedTrips] = useState<any[]>([]);
  const [loadingTrips, setLoadingTrips] = useState(false);
  const [aiHistoryDeleteStatus, setAiHistoryDeleteStatus] = useState<string | null>(null);

  const fetchSavedTrips = async () => {
    setLoadingTrips(true);
    try {
      const res = await fetch('/api/trips');
      const json = await res.json();
      if (json.success && json.trips) {
        setSavedTrips(json.trips);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingTrips(false);
    }
  };

  const handleDuplicateTrip = async (tripId: string) => {
    try {
      const res = await fetch(`/api/trips/${tripId}/duplicate`, { method: 'POST' });
      const json = await res.json();
      if (json.success) {
        fetchSavedTrips();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteTrip = async (tripId: string) => {
    if (!confirm('Are you sure you want to delete this trip plan?')) return;
    try {
      const res = await fetch(`/api/trips/${tripId}`, { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setSavedTrips((prev) => prev.filter((t) => t.id !== tripId));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteAiHistory = async () => {
    if (!confirm('Are you sure you want to permanently delete your AI chat and planning history?')) return;
    try {
      const res = await fetch('/api/account/ai-history', { method: 'DELETE' });
      const json = await res.json();
      if (json.success) {
        setAiHistoryDeleteStatus(json.message || 'AI history permanently deleted.');
        setTimeout(() => setAiHistoryDeleteStatus(null), 4000);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Cancel / Refund Modal state
  const [selectedBookingForCancel, setSelectedBookingForCancel] = useState<any | null>(null);
  const [cancelReason, setCancelReason] = useState('Change of travel plan');
  const [cancelSubmitting, setCancelSubmitting] = useState(false);
  const [cancelError, setCancelError] = useState('');
  const [cancelResultMsg, setCancelResultMsg] = useState('');
  const [cancelSuccess, setCancelSuccess] = useState(false);

  useEffect(() => {
    if (initialServerUser && !storeUser) {
      login(initialServerUser);
    }
  }, [initialServerUser, storeUser, login]);

  const loadAccountData = async () => {
    fetchSavedTrips();
    try {
      const [profRes, trRes, bkRes, sessRes] = await Promise.all([
        fetch('/api/account/profile'),
        fetch('/api/account/travelers'),
        fetch('/api/account/bookings'),
        fetch('/api/account/sessions'),
      ]);

      if (profRes.ok) {
        const pd = await profRes.json();
        if (pd.profile) {
          setProfileName(pd.profile.name);
          if (pd.profile.notificationPref) setNotifPref(pd.profile.notificationPref);
          setPriceAlerts(pd.profile.priceAlerts || []);
          setConsents(pd.profile.consents || []);
          setCoupons(pd.profile.coupons || []);
        }
      }
      if (trRes.ok) {
        const td = await trRes.json();
        setTravelers(td.travelers || []);
      }
      if (bkRes.ok) {
        const bd = await bkRes.json();
        setBookingsList(bd.bookings || []);
      }
      if (sessRes.ok) {
        const sd = await sessRes.json();
        setSessions(sd.sessions || []);
      }
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    if (currentUser) {
      loadAccountData();
    }
  }, [currentUser?.id]);

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200 shadow-float text-center space-y-4">
          <Lock className="w-12 h-12 text-brand-orange mx-auto" />
          <h1 className="text-xl font-extrabold text-brand-navy">
            {isBn ? 'আপনার অ্যাকাউন্টে সাইন ইন করুন' : 'Sign In Required'}
          </h1>
          <p className="text-xs text-slate-500">
            {isBn
              ? 'আপনার ব্যক্তিগত বুকিং, সংরক্ষিত যাত্রী এবং ইনভয়েস দেখতে অনুগ্রহ করে লগ ইন করুন।'
              : 'Please sign in to access your bookings, saved travelers, invoices, and security settings.'}
          </p>
          <div className="flex gap-3 justify-center pt-2">
            <Link
              href="/login?redirect=/account"
              className="px-6 py-2.5 rounded-xl bg-brand-navy text-white text-xs font-bold"
            >
              {isBn ? 'লগ ইন' : 'Sign In'}
            </Link>
            <Link
              href="/signup?redirect=/account"
              className="px-6 py-2.5 rounded-xl bg-brand-orange text-white text-xs font-bold"
            >
              {isBn ? 'অ্যাকাউন্ট খুলুন' : 'Create Account'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredBookings = bookingsList.filter((b) => {
    if (bookingFilter === 'ALL') return true;
    if (bookingFilter === 'CONFIRMED') return b.status === 'CONFIRMED' || b.status === 'PAID' || b.status === 'TICKETED';
    if (bookingFilter === 'PENDING') return b.status === 'PENDING' || b.status === 'PAYMENT_PENDING' || b.status === 'TICKET_PENDING';
    if (bookingFilter === 'CANCELLED') return b.status === 'CANCELLED' || b.status === 'REFUNDED' || b.status === 'VOIDED';
    return b.status === bookingFilter;
  });

  const handleRequestCancel = async () => {
    if (!selectedBookingForCancel || cancelSubmitting) return;
    setCancelSubmitting(true);
    setCancelError('');
    try {
      const res = await fetch('/api/account/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingId: selectedBookingForCancel.id,
          reason: cancelReason,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCancelSuccess(true);
        setCancelResultMsg(
          data.refund?.message ||
            (data.refund?.refunded
              ? `Cancellation & refund of ৳${Math.round(data.refund.refundAmountBDT || 0).toLocaleString()} processed (${data.refund.creditNoteNumber})!`
              : 'Booking cancelled successfully.')
        );
        await loadAccountData();
        setTimeout(() => {
          setCancelSuccess(false);
          setCancelResultMsg('');
          setSelectedBookingForCancel(null);
        }, 2500);
      } else {
        setCancelError(data.error || 'Could not process cancellation');
      }
    } catch {
      setCancelError('Network error while processing cancellation.');
    } finally {
      setCancelSubmitting(false);
    }
  };

  const handleSaveTraveler = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    const res = await fetch('/api/account/travelers', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: 'MR',
        firstName: trFirstName,
        lastName: trLastName,
        dateOfBirth: trDob,
        gender: 'MALE',
        nationality: 'Bangladeshi',
        idType: trIdType,
        idNumber: trIdNumber,
        passportExpiry: trIdType === 'PASSPORT' ? trPassportExpiry : '',
        relationship: trRelationship,
        isDefault: travelers.length === 0,
      }),
    });
    const data = await res.json();
    if (data.success) {
      setShowAddTraveler(false);
      setTrFirstName('');
      setTrLastName('');
      setTrIdNumber('');
      loadAccountData();
      setStatusMessage('Traveler saved with AES-256-GCM encryption at rest.');
    } else {
      setErrorMessage(data.error || 'Could not save traveler');
    }
  };

  const handleDeleteTraveler = async (id: string) => {
    await fetch(`/api/account/travelers?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    loadAccountData();
  };

  const handleRevealId = async (travelerId: string) => {
    setErrorMessage('');
    const res = await fetch('/api/account/travelers', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ travelerId }),
    });
    const data = await res.json();
    if (data.requiresReauth) {
      setReauthTargetId(travelerId);
      return;
    }
    if (data.success && data.idNumber) {
      setRevealedIds((prev) => ({ ...prev, [travelerId]: data.idNumber }));
    } else {
      setErrorMessage(data.error || 'Could not reveal ID');
    }
  };

  const handleReauthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/auth/reauthenticate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: reauthPassword }),
    });
    const data = await res.json();
    if (data.success && reauthTargetId) {
      const target = reauthTargetId;
      setReauthTargetId(null);
      setReauthPassword('');
      await handleRevealId(target);
    } else {
      setErrorMessage(data.error || 'Re-authentication failed');
    }
  };

  const handleRequestMergeOtp = async () => {
    const res = await fetch('/api/auth/merge-bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'REQUEST_OTP' }),
    });
    const data = await res.json();
    if (data.success) {
      setMergeOtpSent(true);
      setMergeMessage(data.message);
    }
  };

  const handleVerifyMergeOtp = async () => {
    const res = await fetch('/api/auth/merge-bookings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'VERIFY_AND_MERGE', otpCode: mergeOtp }),
    });
    const data = await res.json();
    if (data.success) {
      setUnlinkedGuestBookingsCount(0);
      setMergeOtpSent(false);
      setStatusMessage(data.message);
      loadAccountData();
    } else {
      setErrorMessage(data.error || 'Invalid OTP');
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/account/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: profileName,
        notificationPref: notifPref,
      }),
    });
    if (res.ok) {
      setStatusMessage('Profile & Notification preferences updated.');
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    const res = await fetch('/api/auth/password/change', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    const data = await res.json();
    if (data.success) {
      setCurrentPassword('');
      setNewPassword('');
      setStatusMessage(data.message);
    } else {
      setErrorMessage(data.error || 'Password update failed');
    }
  };

  const handleStart2FA = async () => {
    const res = await fetch('/api/account/2fa');
    const data = await res.json();
    if (data.success) {
      setTotpSetup({ secret: data.setupSecret, uri: data.otpauthUri });
    }
  };

  const handleVerify2FA = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!totpSetup) return;
    const res = await fetch('/api/account/2fa', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret: totpSetup.secret, code: totpVerifyCode }),
    });
    const data = await res.json();
    if (data.success) {
      setRecoveryCodesOnce(data.recoveryCodes || []);
      setTotpSetup(null);
      setStatusMessage(data.message);
    } else {
      setErrorMessage(data.error || 'Invalid 2FA code');
    }
  };

  const handleRevokeSession = async (sessionId?: string, all = false) => {
    const url = all
      ? '/api/account/sessions?all=true'
      : `/api/account/sessions?sessionId=${encodeURIComponent(sessionId || '')}`;
    await fetch(url, { method: 'DELETE' });
    loadAccountData();
    setStatusMessage(all ? 'Signed out of all other devices.' : 'Device session revoked.');
  };

  const handleDeleteAccount = async (action: 'SCHEDULE_DELETE' | 'ANONYMIZE_NOW') => {
    setErrorMessage('');
    const res = await fetch('/api/account/privacy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, confirmText: deleteConfirmText }),
    });
    const data = await res.json();
    if (data.success) {
      await logout();
      router.push('/login');
    } else {
      setErrorMessage(data.error || 'Confirmation required');
    }
  };

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      {/* Profile Header */}
      <div className="bg-brand-navy text-white py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-brand-orange text-white flex items-center justify-center font-extrabold text-2xl shadow-lg">
              {currentUser.name?.charAt(0) || 'T'}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-extrabold text-white">{currentUser.name}</h1>
                <span className="px-2 py-0.5 rounded-full bg-brand-teal text-white text-[10px] font-extrabold uppercase">
                  {currentUser.role}
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 text-[11px] font-bold flex items-center gap-1">
                  <Award className="w-3 h-3" />
                  <span>{currentUser.loyaltyPoints || 1250} pts</span>
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                {currentUser.email || 'No email linked'} &bull; {currentUser.phone || '+8801819123456'}
                {currentUser.referralCode && (
                  <span className="ml-2 text-brand-orange font-mono font-bold">
                    &bull; Referral: {currentUser.referralCode}
                  </span>
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              await logout();
              window.location.href = '/login?notice=logged_out';
            }}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-bold text-slate-200 hover:text-white transition-colors flex items-center gap-2 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>{isBn ? 'লগ আউট' : 'Sign Out'}</span>
          </button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 space-y-6">
        {/* Guest Bookings Merge Prompt */}
        {unlinkedGuestBookingsCount > 0 && (
          <div className="bg-amber-50 border border-amber-300 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs space-y-1">
              <p className="font-extrabold text-brand-navy">
                We found {unlinkedGuestBookingsCount} previous guest booking(s) matching your contact!
              </p>
              <p className="text-slate-600">
                Verify ownership by OTP to link those tickets and invoices to your account.
              </p>
            </div>
            {!mergeOtpSent ? (
              <button
                type="button"
                onClick={handleRequestMergeOtp}
                className="px-4 py-2 rounded-xl bg-brand-orange text-white text-xs font-bold whitespace-nowrap"
              >
                Send OTP to Link Bookings
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={6}
                  value={mergeOtp}
                  onChange={(e) => setMergeOtp(e.target.value)}
                  placeholder="123456"
                  className="w-28 px-3 py-1.5 rounded-lg border border-amber-300 text-xs font-mono font-bold text-center"
                />
                <button
                  type="button"
                  onClick={handleVerifyMergeOtp}
                  className="px-4 py-1.5 rounded-lg bg-brand-navy text-white text-xs font-bold"
                >
                  Verify & Link
                </button>
              </div>
            )}
          </div>
        )}

        {statusMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between">
            <span>{statusMessage}</span>
            <button onClick={() => setStatusMessage('')} className="text-emerald-600 font-bold">
              Dismiss
            </button>
          </div>
        )}

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
            <span>{errorMessage}</span>
            <button onClick={() => setErrorMessage('')} className="text-rose-600 font-bold">
              Dismiss
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          {/* Left Navigation Tabs (Horizontal on mobile, vertical sidebar on lg) */}
          <aside className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-2 sm:p-3 shadow-sm flex lg:flex-col overflow-x-auto no-scrollbar gap-1.5 lg:gap-0 lg:space-y-1">
            {[
              { id: 'bookings', label: isBn ? 'আমার বুকিংসমূহ' : 'My Bookings', icon: Briefcase, count: bookingsList.length },
              { id: 'trips', label: isBn ? 'আমার গ্রুপ ট্যুরসমূহ' : 'My Group Tours', icon: Sparkles, count: savedTrips.length },
              { id: 'travelers', label: isBn ? 'সংরক্ষিত যাত্রীগণ' : 'Saved Travelers', icon: Users, count: travelers.length },
              { id: 'wishlist', label: isBn ? 'উইশলিস্ট ও অ্যালার্ট' : 'Wishlist & Alerts', icon: Heart, count: wishlist.length },
              { id: 'invoices', label: isBn ? 'ইনভয়েস ও পেমেন্ট' : 'Invoices & Receipts', icon: CreditCard, count: bookingsList.length },
              { id: 'coupons', label: isBn ? 'কুপন ও লয়ালটি' : 'Coupons & Loyalty', icon: Tag, count: coupons.length || 1 },
              { id: 'profile', label: isBn ? 'প্রোফাইল ও নোটিফিকেশন' : 'Profile & Alerts', icon: Bell },
              { id: 'security', label: isBn ? 'নিরাপত্তা ও সেশন (2FA)' : 'Security & Sessions', icon: ShieldCheck },
              { id: 'privacy', label: isBn ? 'প্রাইভেসি সেন্টার' : 'Privacy & Data', icon: Lock },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center justify-between p-2.5 sm:p-3 rounded-xl text-xs font-bold transition-all whitespace-nowrap shrink-0 lg:w-full min-h-[40px] gap-2 ${
                    isActive
                      ? 'bg-brand-navy text-white shadow-sm'
                      : 'text-slate-700 hover:bg-slate-50 bg-slate-50/70 lg:bg-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon className={`w-4 h-4 ${isActive ? 'text-brand-orange' : 'text-slate-400'}`} />
                    <span>{tab.label}</span>
                  </div>
                  {tab.count !== undefined && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full ${
                        isActive ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </aside>

          {/* Main Content Area */}
          <main className="lg:col-span-9 space-y-6">
            {/* TAB: MY BOOKINGS */}
            {activeTab === 'bookings' && (
              <div className="space-y-4">
                <div className="bg-white rounded-2xl p-5 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-brand-navy">
                      {isBn ? 'আমার বুকিং এবং ই-টিকিট' : 'My Bookings & E-Tickets'}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Download verified tickets, share itineraries, or request sourced refunds
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl">
                    {(['ALL', 'CONFIRMED', 'PENDING', 'CANCELLED'] as const).map((st) => (
                      <button
                        key={st}
                        onClick={() => setBookingFilter(st)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          bookingFilter === st
                            ? 'bg-white text-brand-navy shadow-sm'
                            : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {st === 'CONFIRMED' ? 'Upcoming' : st}
                      </button>
                    ))}
                  </div>
                </div>

                {filteredBookings.length === 0 ? (
                  <div className="bg-white rounded-3xl p-12 text-center border border-slate-200 space-y-3">
                    <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
                    <h3 className="text-base font-bold text-slate-700">No bookings found</h3>
                    <Link
                      href="/flights"
                      className="inline-block px-5 py-2.5 rounded-xl bg-brand-orange text-white text-xs font-bold"
                    >
                      Explore Flights, Trains & Hotels
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredBookings.map((booking) => {
                      const firstItem = booking.items?.[0];
                      return (
                        <div
                          key={booking.id}
                          className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all"
                        >
                          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                              <span className="px-2.5 py-1 rounded-md bg-slate-100 text-brand-navy font-mono font-extrabold text-xs">
                                PNR: {booking.bookingReference}
                              </span>
                              <span className="text-xs font-bold text-slate-500 uppercase">
                                {booking.bookingType}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                  booking.status === 'CONFIRMED' || booking.status === 'PAID'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : booking.status === 'CANCELLED' ||
                                      booking.status === 'VOIDED' ||
                                      booking.status === 'REFUNDED'
                                    ? 'bg-rose-50 text-rose-700'
                                    : 'bg-amber-50 text-amber-700'
                                }`}
                              >
                                <CheckCircle className="w-3 h-3" />
                                <span>{booking.status}</span>
                              </span>
                              {booking.refunds && booking.refunds.length > 0 && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-teal-50 text-teal-800 border border-teal-200">
                                  Refunded {formatPrice(Math.round(booking.refunds[0].amountPaisa / 100), currency, locale)}
                                  {booking.refunds[0].creditNoteNumber ? ` • ${booking.refunds[0].creditNoteNumber}` : ''}
                                </span>
                              )}
                            </div>

                            <div className="text-right">
                              <span className="text-xs text-slate-400 block">
                                {booking.status === 'PENDING' && booking.payments?.[0]?.gatewayName === 'OFFICE'
                                  ? 'Cash Due (Office)'
                                  : booking.status === 'REFUNDED'
                                  ? 'Original Amount'
                                  : 'Total Paid'}
                              </span>
                              <strong className="text-base font-extrabold text-brand-navy">
                                {formatPrice(booking.totalAmount, currency, locale)}
                              </strong>
                            </div>
                          </div>

                          <div className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                              <h4 className="font-bold text-slate-900 text-base">
                                {firstItem?.title || `${booking.bookingType} Reservation`}
                              </h4>
                              <p className="text-xs text-slate-600 mt-1">
                                {firstItem?.description || 'Confirmed itinerary'}
                              </p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setSelectedBookingForTicket(booking)}
                                className="px-3.5 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5 text-brand-orange" />
                                <span>Download E-Ticket</span>
                              </button>

                              <button
                                onClick={() => setSelectedBookingForTicket(booking)}
                                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                              >
                                <Printer className="w-3.5 h-3.5 text-brand-teal" />
                                <span>Print Ticket</span>
                              </button>

                              <Link
                                href={`/${booking.bookingType.toLowerCase() === 'flight' ? 'flights' : booking.bookingType.toLowerCase()}`}
                                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5"
                              >
                                <RotateCcw className="w-3.5 h-3.5 text-brand-orange" />
                                <span>Rebook</span>
                              </Link>

                              {!['CANCELLED', 'VOIDED', 'REFUNDED'].includes(booking.status) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setCancelError('');
                                    setCancelSuccess(false);
                                    setCancelResultMsg('');
                                    setSelectedBookingForCancel(booking);
                                  }}
                                  className="px-3.5 py-2 rounded-xl border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>
                                    {booking.status === 'PAID' || booking.status === 'CONFIRMED'
                                      ? isBn
                                        ? 'বাতিল ও রিফান্ড'
                                        : 'Cancel & Refund'
                                      : isBn
                                      ? 'বুকিং বাতিল করুন'
                                      : 'Cancel Booking'}
                                  </span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* TAB: MY AI TRIPS */}
            {activeTab === 'trips' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
                  <div>
                    <h2 className="text-lg font-extrabold text-brand-navy flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-brand-orange" />
                      <span>{isBn ? 'আমার সংরক্ষিত গ্রুপ ট্যুরসমূহ' : 'My Group & Rag Tour Plans'}</span>
                    </h2>
                    <p className="text-xs text-slate-500">
                      {isBn ? 'আপনার সংরক্ষিত গ্রুপ রুটিন ও জনপ্রতি চাঁদার হিসাব' : 'Saved University Rag Tour & group itineraries, cost breakdowns, and printable proposals'}
                    </p>
                  </div>
                  <Link
                    href="/planner"
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold shadow-xs whitespace-nowrap self-start sm:self-auto cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isBn ? 'নতুন গ্রুপ ট্যুর সাজান' : 'Plan Group Tour'}</span>
                  </Link>
                </div>

                {loadingTrips ? (
                  <div className="py-12 text-center text-xs text-slate-500 animate-pulse">
                    Loading your saved group tours...
                  </div>
                ) : savedTrips.length === 0 ? (
                  <div className="py-12 text-center text-slate-500 text-xs border border-dashed border-slate-200 rounded-2xl space-y-3">
                    <Sparkles className="w-8 h-8 text-brand-orange mx-auto opacity-60" />
                    <p className="font-semibold text-slate-700">No saved group tour plans yet.</p>
                    <p className="text-slate-400 max-w-sm mx-auto text-[11px]">
                      Use the Group Trip Planner to organize university batch excursions, group tours, calculate per-person fees, and share proposals!
                    </p>
                    <Link
                      href="/planner"
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-navy text-white font-bold text-xs shadow-xs"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Start Planning</span>
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {savedTrips.map((trip) => (
                      <div
                        key={trip.id}
                        className="p-5 rounded-2xl border border-slate-200 hover:border-brand-navy/30 transition-all bg-white hover:shadow-xs space-y-4 flex flex-col justify-between"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-brand-orange bg-brand-orange/10 px-2.5 py-0.5 rounded-full">
                              {trip.status}
                            </span>
                            <span className="text-slate-400">
                              {new Date(trip.createdAt).toLocaleDateString()}
                            </span>
                          </div>
                          <h3 className="font-extrabold text-base text-brand-navy leading-snug">
                            {trip.title}
                          </h3>
                          <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                            {trip.destinationSummary}
                          </p>
                          <div className="pt-2 text-xs font-bold text-slate-800 flex items-center justify-between border-t border-slate-100">
                            <span>Estimated Budget:</span>
                            <span className="text-brand-navy font-black text-sm">৳{trip.budgetMax?.toLocaleString()} BDT</span>
                          </div>
                        </div>

                        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap text-xs font-bold">
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDuplicateTrip(trip.id)}
                              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                              title="Duplicate Trip"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => window.open(`/api/trips/${trip.id}/export`, '_blank')}
                              className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 cursor-pointer"
                              title="Export Printable PDF"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                            <button
                              onClick={() => handleDeleteTrip(trip.id)}
                              className="p-2 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                              title="Delete Trip"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <Link
                            href={`/planner?tripId=${trip.id}`}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold transition-all shadow-2xs"
                          >
                            <span>Open Planner</span>
                            <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: SAVED TRAVELERS (ENCRYPTED AT REST) */}
            {activeTab === 'travelers' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <h2 className="text-lg font-extrabold text-brand-navy">
                      Saved Traveler Profiles (AES-256-GCM Encrypted)
                    </h2>
                    <p className="text-xs text-slate-500">
                      NID, Birth Registration, and Passport numbers are encrypted at rest and masked by default
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddTraveler(!showAddTraveler)}
                    className="px-4 py-2 rounded-xl bg-brand-orange text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Traveler</span>
                  </button>
                </div>

                {reauthTargetId && (
                  <form
                    onSubmit={handleReauthSubmit}
                    className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex flex-col sm:flex-row items-center gap-3 text-xs"
                  >
                    <span className="font-bold text-amber-950">
                      Re-enter your password to reveal full unmasked ID number:
                    </span>
                    <input
                      type="password"
                      required
                      value={reauthPassword}
                      onChange={(e) => setReauthPassword(e.target.value)}
                      placeholder="Current password"
                      className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white"
                    />
                    <button
                      type="submit"
                      className="px-4 py-1.5 rounded-lg bg-brand-navy text-white font-bold"
                    >
                      Verify & Reveal
                    </button>
                  </form>
                )}

                {showAddTraveler && (
                  <form
                    onSubmit={handleSaveTraveler}
                    className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs"
                  >
                    <h3 className="font-bold text-brand-navy text-sm">Add New Traveler Profile</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="text"
                        required
                        value={trFirstName}
                        onChange={(e) => setTrFirstName(e.target.value)}
                        placeholder="First Name (as on ID)"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                      <input
                        type="text"
                        required
                        value={trLastName}
                        onChange={(e) => setTrLastName(e.target.value)}
                        placeholder="Last Name"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                      <input
                        type="date"
                        required
                        value={trDob}
                        onChange={(e) => setTrDob(e.target.value)}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                      <select
                        value={trIdType}
                        onChange={(e) => setTrIdType(e.target.value as any)}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                      >
                        <option value="NID">Bangladesh NID</option>
                        <option value="PASSPORT">Passport</option>
                        <option value="BIRTH_REGISTRATION">Birth Registration</option>
                      </select>
                      <input
                        type="text"
                        required
                        value={trIdNumber}
                        onChange={(e) => setTrIdNumber(e.target.value)}
                        placeholder="ID / Passport Number"
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                      />
                      {trIdType === 'PASSPORT' && (
                        <input
                          type="date"
                          value={trPassportExpiry}
                          onChange={(e) => setTrPassportExpiry(e.target.value)}
                          className="px-3 py-2 rounded-xl border border-slate-200 bg-white"
                        />
                      )}
                      <select
                        value={trRelationship}
                        onChange={(e) => setTrRelationship(e.target.value as any)}
                        className="px-3 py-2 rounded-xl border border-slate-200 bg-white font-bold"
                      >
                        <option value="SELF">Self</option>
                        <option value="SPOUSE">Spouse</option>
                        <option value="CHILD">Child</option>
                        <option value="PARENT">Parent</option>
                        <option value="OTHER">Other</option>
                      </select>
                    </div>
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAddTraveler(false)}
                        className="px-4 py-2 rounded-xl border border-slate-300 text-slate-600 font-bold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-5 py-2 rounded-xl bg-brand-navy text-white font-bold"
                      >
                        Encrypt & Save Traveler
                      </button>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {travelers.map((tr) => (
                    <div
                      key={tr.id}
                      className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2 relative"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded bg-brand-teal/10 text-brand-teal">
                          {tr.relationship} {tr.isDefault ? '• Default' : ''}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleRevealId(tr.id)}
                            className="text-[11px] font-bold text-brand-navy hover:text-brand-orange flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Reveal ID</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteTraveler(tr.id)}
                            className="text-rose-500 hover:text-rose-700"
                            aria-label="Delete traveler"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                      <h4 className="font-bold text-slate-900 text-base">
                        {tr.title}. {tr.firstName} {tr.lastName}
                      </h4>
                      <div className="text-xs text-slate-600 space-y-1">
                        <p>
                          {tr.idType}:{' '}
                          <strong className="font-mono text-brand-navy">
                            {revealedIds[tr.id] || tr.idNumberMasked}
                          </strong>
                        </p>
                        <p>DOB: {tr.dateOfBirth} &bull; {tr.nationality}</p>
                        {tr.passportExpiryWarning?.isExpiringSoon && (
                          <p className="text-[11px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded inline-block">
                            ⚠️ Passport expires in {tr.passportExpiryWarning.daysRemaining} days (&lt; 6 months)
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: WISHLIST & PRICE ALERTS */}
            {activeTab === 'wishlist' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
                <h2 className="text-lg font-extrabold text-brand-navy">Saved Wishlist & Price Alerts</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {wishlist.map((slug) => (
                    <div
                      key={slug}
                      className="p-4 rounded-xl border border-slate-200 flex items-center justify-between"
                    >
                      <div>
                        <span className="text-[10px] font-bold text-brand-orange uppercase">Saved Item</span>
                        <h4 className="font-bold text-slate-900 text-sm capitalize mt-0.5">
                          {slug.replace(/-/g, ' ')}
                        </h4>
                      </div>
                      <button
                        type="button"
                        onClick={() => toggleWishlist(slug)}
                        className="text-xs font-bold text-rose-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: INVOICES & CREDIT NOTES */}
            {activeTab === 'invoices' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
                <h2 className="text-lg font-extrabold text-brand-navy">
                  Payment History, Fiscal Invoices & Credit Notes
                </h2>
                <div className="space-y-3 text-xs">
                  {bookingsList.map((b) => (
                    <div
                      key={b.id}
                      className="p-4 rounded-xl border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <p className="font-bold text-brand-navy">
                          Invoice {b.invoices?.[0]?.invoiceNumber || `INV-2026-${b.bookingReference}`}
                        </p>
                        <p className="text-slate-500">
                          Booking Ref: {b.bookingReference} &bull; {b.bookingType} &bull; Status: {b.status}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <strong className="text-sm text-brand-orange">
                          {formatPrice(b.totalAmount, currency, locale)}
                        </strong>
                        <button
                          onClick={() => window.print()}
                          className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 font-bold text-slate-700 flex items-center gap-1"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>Invoice PDF</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: COUPONS & LOYALTY */}
            {activeTab === 'coupons' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-brand-navy text-white">
                  <div>
                    <span className="text-[11px] uppercase text-slate-300 font-bold">
                      Horizon Rewards Balance
                    </span>
                    <p className="text-2xl font-extrabold text-brand-orange">
                      {currentUser.loyaltyPoints || 1250} Loyalty Points
                    </p>
                  </div>
                  <div className="text-xs">
                    <span className="text-slate-300 block">Your Referral Code:</span>
                    <strong className="font-mono text-base text-white">
                      {currentUser.referralCode || 'TANVIR2026'}
                    </strong>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    { code: 'WELCOME500', desc: '৳500 off your first flight or hotel booking', tag: 'Welcome Bonus' },
                    { code: 'BKASH15', desc: '15% instant discount on domestic flights with bKash', tag: 'MFS Offer' },
                    { code: 'COX20', desc: '20% off luxury beach resorts in Cox’s Bazar', tag: 'Hotel Deal' },
                  ].map((cp) => (
                    <div
                      key={cp.code}
                      className="p-4 rounded-xl border-2 border-dashed border-brand-orange/40 bg-amber-50/30 flex items-center justify-between"
                    >
                      <div>
                        <span className="text-[10px] font-bold text-brand-orange uppercase">{cp.tag}</span>
                        <h4 className="font-mono font-extrabold text-brand-navy text-lg">{cp.code}</h4>
                        <p className="text-xs text-slate-600 mt-0.5">{cp.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: PROFILE & NOTIFICATION PREFERENCES */}
            {activeTab === 'profile' && (
              <form
                onSubmit={handleSaveProfile}
                className="bg-white rounded-2xl p-6 border border-slate-200 space-y-5 text-xs"
              >
                <h2 className="text-lg font-extrabold text-brand-navy">
                  Profile & Multi-Channel Notification Preferences
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Full Name</label>
                    <input
                      type="text"
                      value={profileName}
                      onChange={(e) => setProfileName(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Registered Contact</label>
                    <input
                      type="text"
                      disabled
                      value={`${currentUser.email || ''} • ${currentUser.phone || ''}`}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-3 pt-3 border-t border-slate-100">
                  <h3 className="font-bold text-slate-900 text-sm">Notification Channels</h3>
                  <label className="flex items-center justify-between p-3 rounded-xl bg-slate-50">
                    <div>
                      <span className="font-bold text-slate-800 block">
                        Transactional Booking & Ticket Updates (Required)
                      </span>
                      <span className="text-[11px] text-slate-500">
                        E-tickets, PNR alerts, and schedule changes via Email & SMS cannot be disabled.
                      </span>
                    </div>
                    <input type="checkbox" checked disabled className="rounded text-brand-teal" />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 cursor-pointer">
                    <span>Trip Departure Reminders (SMS & Email)</span>
                    <input
                      type="checkbox"
                      checked={notifPref.tripRemindersEmail}
                      onChange={(e) =>
                        setNotifPref({ ...notifPref, tripRemindersEmail: e.target.checked })
                      }
                      className="rounded text-brand-orange"
                    />
                  </label>

                  <label className="flex items-center justify-between p-3 rounded-xl border border-slate-200 cursor-pointer">
                    <span>Promotional Offers & Seasonal Discounts (Opt-in)</span>
                    <input
                      type="checkbox"
                      checked={notifPref.offersEmail}
                      onChange={(e) => setNotifPref({ ...notifPref, offersEmail: e.target.checked })}
                      className="rounded text-brand-orange"
                    />
                  </label>
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-brand-navy text-white font-bold text-xs"
                >
                  Save Profile & Preferences
                </button>
              </form>
            )}

            {/* TAB: SECURITY, 2FA & ACTIVE SESSIONS */}
            {activeTab === 'security' && (
              <div className="space-y-6">
                {/* Change Password */}
                <form
                  onSubmit={handleChangePassword}
                  className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4 text-xs"
                >
                  <h2 className="text-lg font-extrabold text-brand-navy">Change Password</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      placeholder="Current password"
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="New password (min 8 chars)"
                      className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-brand-navy text-white font-bold"
                  >
                    Update Password & Revoke Other Sessions
                  </button>
                </form>

                {/* Two-Factor Authentication */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-extrabold text-brand-navy">
                        Two-Factor Authentication (TOTP Authenticator)
                      </h3>
                      <p className="text-slate-500">
                        Protect your account with Google Authenticator or Authy + 8 single-use recovery codes
                      </p>
                    </div>
                    {!totpSetup && (
                      <button
                        type="button"
                        onClick={handleStart2FA}
                        className="px-4 py-2 rounded-xl bg-brand-teal text-white font-bold"
                      >
                        {currentUser.totpEnabled ? 'Reconfigure 2FA' : 'Enable 2FA'}
                      </button>
                    )}
                  </div>

                  {totpSetup && (
                    <form
                      onSubmit={handleVerify2FA}
                      className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                    >
                      <p className="font-bold text-slate-800">
                        Enter this Base32 Secret in your Authenticator App:
                      </p>
                      <code className="block p-2.5 rounded bg-white border border-slate-200 font-mono font-bold text-sm text-brand-navy">
                        {totpSetup.secret}
                      </code>
                      <div className="flex gap-2">
                        <input
                          type="text"
                          required
                          maxLength={6}
                          value={totpVerifyCode}
                          onChange={(e) => setTotpVerifyCode(e.target.value)}
                          placeholder="6-digit code"
                          className="px-3 py-2 rounded-lg border border-slate-300 font-mono font-bold"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-lg bg-brand-navy text-white font-bold"
                        >
                          Verify & Activate
                        </button>
                      </div>
                    </form>
                  )}

                  {recoveryCodesOnce && (
                    <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 space-y-2">
                      <p className="font-extrabold text-amber-950">
                        Save Your Backup Recovery Codes (Shown Once Only):
                      </p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono font-bold text-brand-navy">
                        {recoveryCodesOnce.map((rc) => (
                          <span key={rc} className="p-1.5 bg-white rounded border border-amber-200 text-center">
                            {rc}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Active Device Sessions */}
                <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4 text-xs">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-base font-extrabold text-brand-navy">Active Device Sessions</h3>
                      <p className="text-slate-500">Devices currently signed into your account</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRevokeSession(undefined, true)}
                      className="px-3.5 py-2 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold"
                    >
                      Log Out of All Other Devices
                    </button>
                  </div>

                  <div className="space-y-2">
                    {sessions.map((s) => (
                      <div
                        key={s.id}
                        className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <Smartphone className="w-4 h-4 text-brand-teal" />
                          <div>
                            <p className="font-bold text-slate-900">
                              {s.deviceName}{' '}
                              {s.isCurrent && (
                                <span className="ml-1.5 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px]">
                                  Current Device
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {s.approxLocation} &bull; Last active:{' '}
                              {new Date(s.lastActiveAt).toLocaleString()}
                            </p>
                          </div>
                        </div>
                        {!s.isCurrent && (
                          <button
                            type="button"
                            onClick={() => handleRevokeSession(s.id, false)}
                            className="text-rose-600 font-bold hover:underline"
                          >
                            Log out this device
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: PRIVACY CENTER */}
            {activeTab === 'privacy' && (
              <div className="bg-white rounded-2xl p-6 border border-slate-200 space-y-6 text-xs">
                <div>
                  <h2 className="text-lg font-extrabold text-brand-navy">
                    Privacy Center, Data Portability & Account Deletion
                  </h2>
                  <p className="text-slate-500 mt-0.5">
                    Export a machine-readable JSON copy of your personal data or schedule account deletion
                  </p>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                  <div>
                    <p className="font-bold text-slate-900">Download My Personal Data (JSON Archive)</p>
                    <p className="text-slate-500">
                      Includes your profile, bookings, invoices, masked travelers, and consent history
                    </p>
                  </div>
                  <a
                    href="/api/account/privacy"
                    download
                    className="px-4 py-2 rounded-xl bg-brand-navy text-white font-bold flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download JSON</span>
                  </a>
                </div>

                {/* AI Planner History & Deletion */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-brand-orange" />
                      <span>AI Planning & Conversation History</span>
                    </p>
                    <p className="text-slate-500">
                      Permanently delete your AI chat queries, preferences, and generated assistant sessions
                    </p>
                    {aiHistoryDeleteStatus && (
                      <p className="text-emerald-700 font-bold mt-1 text-[11px]">{aiHistoryDeleteStatus}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <a
                      href="/api/account/ai-history"
                      target="_blank"
                      className="px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 font-bold"
                    >
                      Export AI JSON
                    </a>
                    <button
                      type="button"
                      onClick={handleDeleteAiHistory}
                      className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete AI History</span>
                    </button>
                  </div>
                </div>

                <div className="p-5 rounded-2xl bg-rose-50/60 border border-rose-200 space-y-3">
                  <h3 className="font-extrabold text-rose-900 text-sm">
                    Delete & Anonymize My Account
                  </h3>
                  <p className="text-rose-800 leading-relaxed">
                    Deleting your account removes your personal profile and saved travelers after a 14-day grace period (or immediately if selected), while retaining legally required tax invoice records in anonymized form.
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={deleteConfirmText}
                      onChange={(e) => setDeleteConfirmText(e.target.value)}
                      placeholder='Type "DELETE" to confirm'
                      className="px-3.5 py-2 rounded-xl border border-rose-300 bg-white font-mono font-bold"
                    />
                    <button
                      type="button"
                      disabled={deleteConfirmText !== 'DELETE'}
                      onClick={() => handleDeleteAccount('SCHEDULE_DELETE')}
                      className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white font-bold"
                    >
                      Schedule Deletion (14-Day Grace)
                    </button>
                    <button
                      type="button"
                      disabled={deleteConfirmText !== 'DELETE'}
                      onClick={() => handleDeleteAccount('ANONYMIZE_NOW')}
                      className="px-4 py-2 rounded-xl border border-rose-600 text-rose-700 hover:bg-rose-100 disabled:opacity-40 font-bold"
                    >
                      Anonymize Immediately
                    </button>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Cancel / Refund Request Modal */}
      {selectedBookingForCancel && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl">
            <h3 className="font-extrabold text-lg text-brand-navy">
              Request Cancellation &amp; Refund
            </h3>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1">
              <p className="text-slate-600">
                Booking Reference:{' '}
                <strong className="font-mono text-brand-navy">
                  {selectedBookingForCancel.bookingReference}
                </strong>{' '}
                &bull; Status: <strong>{selectedBookingForCancel.status}</strong>
              </p>
              <p className="text-slate-700 font-semibold">
                {selectedBookingForCancel.items?.[0]?.title || `${selectedBookingForCancel.bookingType} Reservation`}
              </p>
              <p className="text-[11px] text-slate-500">
                {selectedBookingForCancel.payments?.some((p: any) => p.status === 'PAID')
                  ? 'Paid booking: Policy refund (after applicable operator/fare deduction) will be processed back to your payment channel with an official Credit Note.'
                  : 'Pending / Offline cash reservation hold: Cancels immediately with zero online cancellation fee.'}
              </p>
            </div>

            {cancelError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{cancelError}</span>
              </div>
            )}

            {cancelSuccess ? (
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{cancelResultMsg || 'Cancellation & refund processed!'}</span>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase block">
                    Cancellation Reason
                  </label>
                  <select
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="Change of travel plan">Change of travel plan</option>
                    <option value="Flight / Bus schedule change">Flight / Bus schedule change</option>
                    <option value="Medical emergency">Medical emergency</option>
                    <option value="Booked by mistake / Duplicate booking">Booked by mistake / Duplicate booking</option>
                  </select>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    disabled={cancelSubmitting}
                    onClick={() => setSelectedBookingForCancel(null)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer disabled:opacity-50"
                  >
                    Keep Booking
                  </button>
                  <button
                    type="button"
                    disabled={cancelSubmitting}
                    onClick={handleRequestCancel}
                    className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {cancelSubmitting ? 'Processing...' : 'Confirm Cancellation'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <ETicketModal
        isOpen={!!selectedBookingForTicket}
        onClose={() => setSelectedBookingForTicket(null)}
        booking={selectedBookingForTicket}
      />
    </div>
  );
}

export default AccountDashboardClient;
