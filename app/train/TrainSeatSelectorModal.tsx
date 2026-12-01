'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  X,
  Train,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  Users,
  QrCode,
  Printer,
  ChevronRight,
  CreditCard,
  Lock,
} from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { useTranslation } from '@/lib/translations';
import { useBookingStore } from '@/store/bookingStore';
import { useAuthStore } from '@/store/authStore';
import { CheckoutAuthModal } from '@/components/auth/CheckoutAuthModal';

interface TrainSeatSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  train: any;
  fromStationCode: string;
  toStationCode: string;
  journeyDate: string;
  initialClassCode?: string;
}

function normalizeClassKey(raw?: string): string {
  const s = (raw || '').toUpperCase().replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  if (s === 'SHOVAN_CHAIR' || s === 'SHOVON_CHAIR' || s === 'S_CHAIR') return 'SHOVAN_CHAIR';
  if (s === 'SHOVAN' || s === 'SHOVON') return 'SHOVAN';
  if (s === 'SNIGDHA' || s === 'AC_CHAIR') return 'SNIGDHA';
  if (s === 'AC_BERTH' || s === 'AC_B') return 'AC_B';
  if (s === 'AC_SEAT' || s === 'AC_S') return 'AC_S';
  if (s === 'FIRST_SEAT' || s === 'F_SEAT') return 'F_SEAT';
  if (s === 'FIRST_CHAIR' || s === 'F_CHAIR') return 'F_CHAIR';
  if (s === 'FIRST_BERTH' || s === 'F_BERTH') return 'F_BERTH';
  return s;
}

export function TrainSeatSelectorModal({
  isOpen,
  onClose,
  train,
  fromStationCode,
  toStationCode,
  journeyDate,
  initialClassCode,
}: TrainSeatSelectorModalProps) {
  const router = useRouter();
  const { currency, locale } = useTranslation();
  const { setBookingItem, setSelectedSeats: setBookingSeats, setTravelers, setContact } = useBookingStore();
  const { isAuthenticated, user } = useAuthStore();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [coaches, setCoaches] = useState<any[]>([]);
  const [activeCoachIndex, setActiveCoachIndex] = useState(0);

  // Selected seats: Array of { coachCode: string; seatNumber: string; classCode: string }
  const [selectedSeats, setSelectedSeats] = useState<
    Array<{ coachCode: string; seatNumber: string; classCode: string }>
  >([]);

  // 10-Minute Hold session
  const [holdSessionId, setHoldSessionId] = useState<string | null>(null);
  const [holdExpiresAt, setHoldExpiresAt] = useState<Date | null>(null);
  const [secondsRemaining, setSecondsRemaining] = useState<number | null>(null);

  // Passenger form
  const [passengers, setPassengers] = useState<Array<{ name: string; nidNumber: string }>>([
    { name: '', nidNumber: '' },
  ]);
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [confirmedTicket, setConfirmedTicket] = useState<any | null>(null);

  // Auth Modal state for checkout gating
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [pendingProceed, setPendingProceed] = useState(false);

  const [autofilledBadge, setAutofilledBadge] = useState(false);
  const [autofilling, setAutofilling] = useState(false);
  const [autofillNote, setAutofillNote] = useState<string | null>(null);

  const isCleanId = (val: any): string => {
    const str = typeof val === 'string' ? val.trim() : '';
    if (!str || str === '[ENCRYPTED]' || str.includes('*')) return '';
    return str;
  };

  // Centralized autofill function for train ticket lead passenger, NID & contact details
  const autofillTrainUser = async (targetIndex = 0, isManualClick = false) => {
    if (!user) return;
    setAutofilling(true);
    setAutofillNote(null);

    try {
      if (!contactEmail && user.email) setContactEmail(user.email);
      if (!contactPhone && user.phone) setContactPhone(user.phone);

      let resolvedName = user.name || '';
      let resolvedEmail = user.email || '';
      let resolvedPhone = user.phone || '';
      let nid =
        isCleanId((user as any).primaryTraveler?.nidNumber) ||
        isCleanId((user as any).primaryTraveler?.idNumber) ||
        isCleanId((user as any).nidNumber) ||
        isCleanId((user as any).idNumber) ||
        '';

      // Fetch from /api/account/travelers if NID not yet resolved on cached user object
      if (!nid) {
        try {
          const res = await fetch('/api/account/travelers');
          if (res.ok) {
            const data = await res.json();
            if (data.success && Array.isArray(data.travelers)) {
              const primaryWithId =
                data.travelers.find(
                  (t: any) =>
                    (t.isPrimary || t.isDefault || t.relationship === 'SELF') &&
                    (isCleanId(t.nidNumber) || isCleanId(t.idNumber) || isCleanId(t.passportNumber))
                ) ||
                data.travelers.find(
                  (t: any) => isCleanId(t.nidNumber) || isCleanId(t.idNumber) || isCleanId(t.passportNumber)
                );
              if (primaryWithId) {
                nid =
                  isCleanId(primaryWithId.nidNumber) ||
                  isCleanId(primaryWithId.idNumber) ||
                  isCleanId(primaryWithId.passportNumber);
                if (!resolvedName && (primaryWithId.firstName || primaryWithId.lastName)) {
                  resolvedName = `${primaryWithId.firstName || ''} ${primaryWithId.lastName || ''}`.trim();
                }
                if (!resolvedEmail && primaryWithId.email) resolvedEmail = primaryWithId.email;
                if (!resolvedPhone && primaryWithId.phone) resolvedPhone = primaryWithId.phone;
              }
            }
          }
        } catch {}
      }

      // Fallback 1: query /api/auth/me in case login response lacked primaryTraveler
      if (!nid) {
        try {
          const meRes = await fetch('/api/auth/me');
          if (meRes.ok) {
            const meData = await meRes.json();
            const p = meData?.user?.primaryTraveler;
            if (p) {
              nid = isCleanId(p.nidNumber) || isCleanId(p.idNumber) || isCleanId(p.passportNumber);
            }
          }
        } catch {}
      }

      // Fallback 2: check user-scoped cached NID in browser localStorage
      if (!nid && typeof window !== 'undefined' && user.id) {
        try {
          nid = isCleanId(window.localStorage.getItem(`hv_saved_nid_${user.id}`));
        } catch {}
      }

      if (resolvedEmail) setContactEmail(resolvedEmail);
      if (resolvedPhone) setContactPhone(resolvedPhone);

      setPassengers((prev) => {
        const next = [...prev];
        if (next.length === 0) {
          next.push({ name: resolvedName, nidNumber: nid });
        } else {
          next[targetIndex] = {
            name: resolvedName || next[targetIndex]?.name || '',
            nidNumber: nid || next[targetIndex]?.nidNumber || '',
          };
        }
        return next;
      });

      if (nid) {
        setAutofilledBadge(true);
        setTimeout(() => setAutofilledBadge(false), 4000);
      } else if (isManualClick) {
        setAutofillNote(
          'Your name & contact were filled. Please enter your 10 or 17-digit NID once — it will be saved for future autofill.'
        );
      }
    } finally {
      setAutofilling(false);
    }
  };

  // Autofill passenger and contact details when user is authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      if (!contactEmail && user.email) setContactEmail(user.email);
      if (!contactPhone && user.phone) setContactPhone(user.phone);
      autofillTrainUser(0);
    }
  }, [isAuthenticated, user]);

  // Fetch coach availability on open
  useEffect(() => {
    if (!isOpen || !train) return;

    let isMounted = true;
    setLoading(true);
    setError(null);
    setSelectedSeats([]);
    setHoldSessionId(null);
    setHoldExpiresAt(null);
    setConfirmedTicket(null);

    const runId = train.runId || `RUN-${train.trainNumber}-${journeyDate}`;
    const from = fromStationCode || train.fromStationCode || 'DA';
    const to = toStationCode || train.toStationCode || 'CA';

    fetch(`/api/train/runs/${runId}/availability?from=${from}&to=${to}`)
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.success && data.coaches) {
          setCoaches(data.coaches);
          const targetKey = normalizeClassKey(initialClassCode);
          const matchedCoachIdx = targetKey
            ? data.coaches.findIndex((c: any) => normalizeClassKey(c.classCode) === targetKey)
            : 0;
          setActiveCoachIndex(matchedCoachIdx >= 0 ? matchedCoachIdx : 0);
          setLoading(false);
        } else {
          setError(data.error || 'Failed to load coach availability for this segment.');
          setLoading(false);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setError('Network error loading train seat map.');
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, train, fromStationCode, toStationCode, journeyDate, initialClassCode]);

  // Countdown timer for 10-minute hold
  useEffect(() => {
    if (!holdExpiresAt) return;

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.floor((holdExpiresAt.getTime() - Date.now()) / 1000));
      setSecondsRemaining(remaining);

      if (remaining <= 0) {
        clearInterval(interval);
        setHoldSessionId(null);
        setHoldExpiresAt(null);
        setSelectedSeats([]);
        setError('Your 10-minute seat reservation hold has expired. Please select your seats again.');
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [holdExpiresAt]);

  if (!isOpen || !train) return null;

  const currentCoach = coaches[activeCoachIndex];

  // Bangladesh Railway coach geometry:
  // Broad Gauge (West / Rajshahi / Khulna / Rangpur / Dinajpur / Benapole) => 3 seats | Aisle | 2 seats per row (3+2)
  // Meter Gauge (East / Chattogram / Cox's Bazar / Sylhet / Mymensingh) => 2 seats | Aisle | 2 seats per row (2+2)
  const BROAD_GAUGE_STATIONS = new Set([
    'RAJ', 'KHL', 'RNG', 'DNP', 'PNC', 'PNR', 'BNP', 'JSR', 'ISD', 'PBN', 'SRJ', 'BGL', 'NTR', 'CHU', 'RJS', 'FRD',
  ]);
  const BROAD_GAUGE_TRAINS = /banalata|silkcity|padma|dhumketu|madhumati|sundarban|chitra|jahanabad|ruposhi|benapole|sagordari|kapotaksha|panchagarh|ekota|drutojan|nilsagar|rangpur|kurigram|lalmoni|burimari|chilahati|simanta|rupsha|barendra|titumir|tungipara/i;

  const isBroadGauge = (() => {
    const fromCode = (fromStationCode || train?.fromStationCode || '').toUpperCase();
    const toCode = (toStationCode || train?.toStationCode || '').toUpperCase();
    const zone = (train?.zone || '').toUpperCase();
    const descriptor = `${train?.name || ''} ${train?.fromStation || ''} ${train?.toStation || ''}`;

    if (
      zone === 'WEST' ||
      BROAD_GAUGE_STATIONS.has(fromCode) ||
      BROAD_GAUGE_STATIONS.has(toCode) ||
      BROAD_GAUGE_TRAINS.test(descriptor) ||
      /rajshahi|khulna|rangpur|dinajpur|benapole|jashore|ishwardi|sirajganj|bogura/i.test(descriptor)
    ) {
      return true;
    }
    return false;
  })();

  const leftRowSize = isBroadGauge ? 3 : 2;
  const rightRowSize = 2;
  const seatsPerRow = leftRowSize + rightRowSize;

  // Group flat coach seats into authentic coach rows (3+2 Broad Gauge or 2+2 Meter Gauge)
  const seatRows: any[][] = [];
  if (currentCoach?.seats?.length) {
    for (let i = 0; i < currentCoach.seats.length; i += seatsPerRow) {
      seatRows.push(currentCoach.seats.slice(i, i + seatsPerRow));
    }
  }

  const refreshAvailability = async () => {
    if (!train) return;
    try {
      const runId = train.runId || `RUN-${train.trainNumber}-${journeyDate}`;
      const from = fromStationCode || train.fromStationCode || 'DA';
      const to = toStationCode || train.toStationCode || 'CA';
      const res = await fetch(`/api/train/runs/${runId}/availability?from=${from}&to=${to}`);
      const data = await res.json();
      if (data.success && data.coaches) {
        setCoaches(data.coaches);
      }
    } catch {}
  };

  // Handle seat click
  const handleSeatClick = async (seat: any) => {
    const isAlreadySelected = selectedSeats.some(
      (s) => s.coachCode === currentCoach.coachCode && s.seatNumber === seat.seatNumber
    );

    // Strictly block clicking any booked or unavailable seat (except deselecting own selected seat)
    if (!isAlreadySelected && (!seat.canBookForJourney || seat.isAvailable === false || seat.occupancyStatus === 'BOOKED')) {
      return;
    }

    const prevSelected = selectedSeats;
    let nextSelected: Array<{ coachCode: string; seatNumber: string; classCode: string }>;

    if (isAlreadySelected) {
      nextSelected = selectedSeats.filter(
        (s) => !(s.coachCode === currentCoach.coachCode && s.seatNumber === seat.seatNumber)
      );
    } else {
      if (selectedSeats.length >= 4) {
        setError('Bangladesh Railway quota permits a maximum of 4 tickets with a single NID.');
        return;
      }
      nextSelected = [
        ...selectedSeats,
        {
          coachCode: currentCoach.coachCode,
          seatNumber: seat.seatNumber,
          classCode: currentCoach.classCode,
        },
      ];
    }

    setSelectedSeats(nextSelected);
    setError(null);

    // Update passengers form array length to match seats
    if (nextSelected.length > 0) {
      setPassengers((prev) => {
        const updated = [...prev];
        while (updated.length < nextSelected.length) {
          updated.push({ name: '', nidNumber: '' });
        }
        const sliced = updated.slice(0, nextSelected.length);
        if (user && sliced.length > 0) {
          if (!sliced[0].name) sliced[0].name = user.name || '';
          if (!sliced[0].nidNumber) {
            let cachedNid = '';
            if (typeof window !== 'undefined' && user.id) {
              try {
                cachedNid = isCleanId(window.localStorage.getItem(`hv_saved_nid_${user.id}`));
              } catch {}
            }
            sliced[0].nidNumber =
              isCleanId((user as any).primaryTraveler?.nidNumber) ||
              isCleanId((user as any).primaryTraveler?.idNumber) ||
              isCleanId((user as any).nidNumber) ||
              cachedNid ||
              '';
          }
        }
        return sliced;
      });

      // Place / refresh hold
      try {
        const from = fromStationCode || train.fromStationCode || 'DA';
        const to = toStationCode || train.toStationCode || 'CA';
        const res = await fetch('/api/train/hold', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            trainNumber: train.trainNumber,
            journeyDate,
            fromStationCode: from,
            toStationCode: to,
            classCode: currentCoach.classCode,
            seats: nextSelected.map((s) => ({ coachCode: s.coachCode, seatNumber: s.seatNumber })),
            holdSessionId: holdSessionId || undefined,
          }),
        });

        const data = await res.json();
        if (res.status === 401 || data.code === 'AUTH_REQUIRED') {
          setSelectedSeats(prevSelected);
          setError('Authentication required: Please sign in or create an account to reserve train seats.');
          return;
        }
        if (data.success) {
          setHoldSessionId(data.holdSessionId);
          setHoldExpiresAt(new Date(data.expiresAt));
        } else {
          // Revert optimistic selection if seat is unavailable and refresh live map
          setSelectedSeats(prevSelected);
          setError(data.error || 'This seat is already booked or held. Please select an available seat.');
          refreshAvailability();
        }
      } catch {
        setSelectedSeats(prevSelected);
        setError('Failed to hold selected seat with booking engine.');
      }
    } else {
      // Released all
      if (holdSessionId) {
        fetch('/api/train/release-hold', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ holdSessionId }),
        }).catch(() => {});
      }
      setHoldSessionId(null);
      setHoldExpiresAt(null);
      setSecondsRemaining(null);
    }
  };

  // Auto-allocate adjacent seats
  const handleAutoAllocate = async (count: number) => {
    setLoading(true);
    setError(null);
    try {
      const from = fromStationCode || train.fromStationCode || 'DA';
      const to = toStationCode || train.toStationCode || 'CA';
      const targetClass = currentCoach?.classCode || train.classes[0]?.classCode || 'SNIGDHA';

      const res = await fetch('/api/train/auto-allocate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trainNumber: train.trainNumber,
          journeyDate,
          fromStationCode: from,
          toStationCode: to,
          classCode: targetClass,
          passengerCount: count,
          preferredCoach: currentCoach?.coachCode,
        }),
      });

      const data = await res.json();
      if (res.status === 401 || data.code === 'AUTH_REQUIRED') {
        setError('Authentication required: Please sign in or create an account to allocate seats.');
        return;
      }
      if (data.success) {
        setHoldSessionId(data.holdSessionId);
        setHoldExpiresAt(new Date(data.expiresAt));
        setSelectedSeats(data.allocatedSeats);

        // Switch active coach to the one containing the first allocated seat
        if (data.allocatedSeats.length > 0) {
          const coachIdx = coaches.findIndex((c) => c.coachCode === data.allocatedSeats[0].coachCode);
          if (coachIdx !== -1) setActiveCoachIndex(coachIdx);
        }

        // Adjust passenger fields
        const newPassengers = Array.from({ length: count }, (_, i) => passengers[i] || { name: '', nidNumber: '' });
        setPassengers(newPassengers);
      } else {
        setError(data.error || 'Could not find contiguous seats in this coach.');
      }
    } catch {
      setError('Network error running auto-allocation.');
    } finally {
      setLoading(false);
    }
  };

  // Proceed to unified /booking checkout pipeline with SSLCommerz payment
  const handleProceedToPayment = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!holdSessionId || selectedSeats.length === 0) {
      setError('Please select seats first.');
      return;
    }

    if (selectedSeats.length > 4) {
      setError('Maximum 4 train tickets can be booked with a single NID.');
      return;
    }

    // Lead passenger (the person booking the ticket) MUST provide a valid NID / Birth Certificate
    const leadNid = (passengers[0]?.nidNumber || '').trim().replace(/[-\s]/g, '');
    if (!leadNid) {
      setError('Please enter your National ID / Birth Certificate number (required for the person booking the ticket).');
      return;
    }

    const isValidNidOrPassport =
      /^\d{10}$/.test(leadNid) ||
      /^\d{13}$/.test(leadNid) ||
      /^\d{17}$/.test(leadNid) ||
      /^[A-Za-z][0-9A-Za-z]{6,8}$/.test(leadNid);
    if (!isValidNidOrPassport) {
      setError('Please enter a valid 10, 13, or 17-digit NID / Birth Certificate (or Passport) number.');
      return;
    }

    if (!isAuthenticated) {
      setPendingProceed(true);
      setAuthModalOpen(true);
      return;
    }

    executeProceedToCheckout();
  };

  const resolveSeatPricing = (seatClassCode?: string) => {
    const key = normalizeClassKey(seatClassCode || currentCoach?.classCode || initialClassCode);
    const classes: any[] = Array.isArray(train?.classes) ? train.classes : [];
    const matchedClass =
      classes.find(
        (c) =>
          normalizeClassKey(c.classCode) === key ||
          normalizeClassKey(c.className) === key
      ) ||
      classes.find(
        (c) =>
          normalizeClassKey(c.classCode) === normalizeClassKey(currentCoach?.classCode) ||
          normalizeClassKey(c.className) === normalizeClassKey(currentCoach?.classCode)
      ) ||
      classes[0];

    const baseFare =
      matchedClass?.fareBDT ??
      (matchedClass?.totalPriceBDT ? Math.max(0, matchedClass.totalPriceBDT - 20) : 350);
    return {
      className: matchedClass?.className || seatClassCode || 'Seat',
      baseFare,
      perTicketTotal: matchedClass?.totalPriceBDT ?? baseFare + 20,
    };
  };

  const totalSelectedBaseFare = selectedSeats.reduce(
    (sum, s) => sum + resolveSeatPricing(s.classCode).baseFare,
    0
  );
  const totalSelectedWithFee = totalSelectedBaseFare + selectedSeats.length * 20;

  const executeProceedToCheckout = () => {
    const selectedCoachSeats = selectedSeats.map((s) => `${s.coachCode}-${s.seatNumber}`);
    const targetClass =
      selectedSeats[0]?.classCode ||
      currentCoach?.classCode ||
      initialClassCode ||
      train.classes[0]?.classCode ||
      'SNIGDHA';
    const avgBaseFare =
      selectedSeats.length > 0
        ? Math.round(totalSelectedBaseFare / selectedSeats.length)
        : resolveSeatPricing(targetClass).baseFare;
    const totalPrice = totalSelectedBaseFare;

    const primaryEnteredName = passengers.find((p) => p.name.trim())?.name.trim() || user?.name || '';
    const primaryEnteredNid = (passengers[0]?.nidNumber || '').trim();

    // Persist entered NID for future seamless autofill on this account
    if (user?.id && primaryEnteredNid && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(`hv_saved_nid_${user.id}`, primaryEnteredNid);
      } catch {}
    }
    if (isAuthenticated && user && primaryEnteredNid && !isCleanId((user as any).primaryTraveler?.nidNumber)) {
      const nameParts = (primaryEnteredName || 'Primary Traveler').split(/\s+/);
      fetch('/api/account/travelers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: 'MR',
          firstName: nameParts[0] || 'Primary',
          lastName: nameParts.slice(1).join(' ') || 'Traveler',
          dateOfBirth: (user as any).dateOfBirth || '1995-01-01',
          gender: (user as any).gender || 'MALE',
          nationality: 'Bangladeshi',
          idType: /^[A-Za-z]/.test(primaryEnteredNid) ? 'PASSPORT' : 'NID',
          idNumber: primaryEnteredNid,
          relationship: 'SELF',
          isDefault: true,
          isPrimary: true,
        }),
      }).catch(() => {});
    }

    // Build passenger snapshots cleanly (name and NID are optional per user selection)
    const passengerSnapshots = selectedSeats.map((seat, idx) => {
      const pass = passengers[idx];
      return {
        name: pass?.name?.trim() || '',
        nidNumber: pass?.nidNumber?.trim() || '',
        coachCode: seat.coachCode || currentCoach?.coachCode,
        seatNumber: seat.seatNumber,
      };
    });

    const mappedTravelers = selectedSeats.map((_, idx) => {
      const rawName = passengers[idx]?.name?.trim() || '';
      const rawNid = passengers[idx]?.nidNumber?.trim() || '';
      const nameParts = rawName ? rawName.split(/\s+/) : [];
      return {
        title: 'MR' as const,
        firstName: nameParts[0] || (idx === 0 && primaryEnteredName ? primaryEnteredName.split(/\s+/)[0] : `Passenger`),
        lastName:
          nameParts.slice(1).join(' ') ||
          (idx === 0 && primaryEnteredName ? primaryEnteredName.split(/\s+/).slice(1).join(' ') : `#${idx + 1}`),
        dateOfBirth: (user as any)?.dateOfBirth || (user as any)?.primaryTraveler?.dateOfBirth || '1995-01-01',
        gender: ((user as any)?.gender || (user as any)?.primaryTraveler?.gender || 'MALE') as 'MALE',
        nationality: 'Bangladeshi',
        idType: 'NID' as const,
        nidNumber: rawNid || (idx === 0 ? primaryEnteredNid : ''),
      };
    });

    setBookingItem('TRAIN', {
      trainNumber: train.trainNumber,
      trainName: train.name,
      fromStation: fromStationCode || train.fromStation,
      toStation: toStationCode || train.toStation,
      journeyDate,
      seats: selectedCoachSeats,
      selectedSeats: selectedCoachSeats,
      coachCode: selectedSeats[0]?.coachCode || currentCoach?.coachCode,
      classCode: targetClass,
      holdSessionId,
      fareBDT: avgBaseFare,
      totalPrice,
      passengers: passengerSnapshots,
      contactPhone,
      contactEmail,
    });

    setBookingSeats(selectedCoachSeats);

    if (mappedTravelers.length > 0) {
      setTravelers(mappedTravelers);
    }

    if (contactPhone || contactEmail) {
      setContact({
        name: primaryEnteredName || 'Traveler',
        email: contactEmail || user?.email || '',
        phone: contactPhone || user?.phone || '',
      });
    }

    onClose();
    router.push('/booking');
  };

  const minutesLeft = secondsRemaining ? Math.floor(secondsRemaining / 60) : 0;
  const secondsLeft = secondsRemaining ? secondsRemaining % 60 : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-6 bg-slate-950/70 backdrop-blur-sm overflow-y-auto">
      <div className="bg-white rounded-2xl sm:rounded-3xl max-w-4xl w-full shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[95vh] sm:max-h-[92vh] flex flex-col">
        {/* Modal Header */}
        <div className="bg-emerald-900 text-white p-3.5 sm:p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/30 flex items-center justify-center">
              <Train className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-base sm:text-lg text-white">
                  {train.name} (#{train.trainNumber})
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-800 text-emerald-200 border border-emerald-700">
                  Segment Allocation
                </span>
              </div>
              <p className="text-xs text-emerald-200 mt-0.5">
                {fromStationCode || train.fromStation} → {toStationCode || train.toStation} • {journeyDate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {holdExpiresAt && secondsRemaining !== null && (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-400 text-slate-950 text-xs font-black shadow-sm animate-pulse">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Hold: {minutesLeft}:{secondsLeft < 10 ? `0${secondsLeft}` : secondsLeft}
                </span>
              </div>
            )}
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-emerald-800 hover:bg-emerald-700 text-emerald-200 flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {error && (
            <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-start gap-3 text-xs text-rose-800">
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {confirmedTicket ? (
            /* Digital E-Ticket Success Confirmation View */
            <div className="space-y-6 py-2">
              <div className="text-center space-y-2">
                <div className="w-14 h-14 bg-emerald-100 text-emerald-700 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h4 className="text-xl font-black text-slate-900">Ticket Reservation Confirmed!</h4>
                <p className="text-xs text-slate-600">
                  Booking Reference: <strong className="font-mono text-emerald-800 text-sm">{confirmedTicket.bookingRef}</strong>
                </p>
              </div>

              {/* Official Digital Ticket Card */}
              <div className="bg-gradient-to-br from-emerald-950 to-slate-900 text-white rounded-3xl p-6 shadow-xl border border-emerald-800 relative overflow-hidden">
                <div className="flex justify-between items-start border-b border-white/10 pb-4 mb-4">
                  <div>
                    <span className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold block">
                      Bangladesh Railway Official E-Ticket
                    </span>
                    <h5 className="text-lg font-black text-white mt-0.5">{confirmedTicket.trainName}</h5>
                    <p className="text-xs text-slate-300">
                      Train #{confirmedTicket.trainNumber} • {confirmedTicket.journeyDate}
                    </p>
                  </div>
                  <div className="bg-white p-2 rounded-xl text-slate-950 text-center">
                    <QrCode className="w-12 h-12 mx-auto" />
                    <span className="text-[9px] font-mono font-bold block mt-0.5">ENCRYPTED</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs border-b border-white/10 pb-4 mb-4">
                  <div>
                    <span className="text-[10px] text-slate-400 block">From</span>
                    <strong className="text-white font-bold">{fromStationCode || train.fromStation}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">To</span>
                    <strong className="text-white font-bold">{toStationCode || train.toStation}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Seats Reserved</span>
                    <strong className="text-amber-300 font-mono font-bold">
                      {confirmedTicket.confirmedSeats?.join(', ')}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">Passenger</span>
                    <strong className="text-white font-bold">{passengers[0]?.name || 'Traveler'}</strong>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Secured via AES-256-GCM Signature Verification</span>
                  <span className="text-emerald-400 font-bold">Verified Status: ACTIVE</span>
                </div>
              </div>

              <div className="flex justify-center gap-3">
                <button
                  onClick={() => window.print()}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 text-xs font-bold inline-flex items-center gap-2 shadow"
                >
                  <Printer className="w-4 h-4" /> Print / Save E-Ticket
                </button>
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-emerald-700 text-white hover:bg-emerald-600 text-xs font-bold"
                >
                  Done
                </button>
              </div>
            </div>
          ) : loading ? (
            <div className="py-16 text-center space-y-3">
              <div className="w-10 h-10 border-4 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-xs font-semibold text-slate-600">
                Checking live segment bitmasks & physical seat allocations...
              </p>
            </div>
          ) : coaches.length === 0 ? (
            <div className="text-center py-12 text-slate-500 text-sm">
              No coach compositions found for this train.
            </div>
          ) : (
            <>
              {/* Quick Auto-Allocate Bar */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 text-slate-800">
                  <Sparkles className="w-4 h-4 text-amber-500 shrink-0" />
                  <div>
                    <strong className="block font-bold">Group Adjacency Auto-Allocation</strong>
                    <span className="text-slate-500 text-[11px]">
                      Packs adjacent seats in the same coach and preserves long segments
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => handleAutoAllocate(cnt)}
                      className="px-2.5 py-1.5 bg-white hover:bg-emerald-50 hover:border-emerald-300 border border-slate-300 text-slate-800 text-xs font-bold rounded-lg transition-all"
                    >
                      {cnt} {cnt === 1 ? 'Seat' : 'Seats'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Coach Tabs */}
              <div>
                <span className="text-xs font-bold text-slate-600 block mb-2">Select Train Coach</span>
                <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
                  {coaches.map((c, idx) => {
                    const coachPricing = resolveSeatPricing(c.classCode);
                    return (
                      <button
                        key={c.coachCode}
                        type="button"
                        onClick={() => setActiveCoachIndex(idx)}
                        className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all whitespace-nowrap flex items-center gap-2 ${
                          activeCoachIndex === idx
                            ? 'bg-emerald-800 text-white border-emerald-900 shadow-sm'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <span>Coach {c.coachCode}</span>
                        <span
                          className={`text-[10px] font-semibold ${
                            activeCoachIndex === idx ? 'text-emerald-100' : 'text-slate-500'
                          }`}
                        >
                          {coachPricing.className} ({formatPrice(coachPricing.perTicketTotal, currency, locale)})
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded ${
                            activeCoachIndex === idx ? 'bg-emerald-700 text-white' : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {c.availableSeatsCount} free
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interactive Physical Seat Grid */}
              <div className="bg-slate-100/80 rounded-2xl p-4 sm:p-5 border border-slate-200">
                <div className="flex items-center justify-between text-xs text-slate-600 mb-3 flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-800">
                      Coach {currentCoach.coachCode} ({currentCoach.classCode}) • {formatPrice(resolveSeatPricing(currentCoach.classCode).perTicketTotal, currency, locale)}/seat • {currentCoach.totalSeats} Total Physical Capacity
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                      {isBroadGauge ? 'Broad Gauge • 3 + 2 Row Layout' : 'Meter Gauge • 2 + 2 Row Layout'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <div className="w-3.5 h-3.5 rounded bg-white border border-emerald-500 shadow-xs" />
                      <span>Available</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3.5 h-3.5 rounded bg-emerald-600 text-white shadow-xs" />
                      <span>Selected (Max 4)</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <div className="w-3.5 h-3.5 rounded bg-slate-300 border border-slate-400" />
                      <span>Booked on Segment</span>
                    </div>
                  </div>
                </div>

                {/* Authentic Coach Seat Matrix (Broad Gauge 3+2 or Meter Gauge 2+2 with Center Aisle) */}
                <div className="max-h-72 overflow-y-auto p-3 sm:p-4 bg-white rounded-xl border border-slate-200 space-y-2.5">
                  <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 pb-2 border-b border-slate-100">
                    <span>Window Side ({leftRowSize} Seats)</span>
                    <span className="text-emerald-700">Center Aisle</span>
                    <span>Window Side ({rightRowSize} Seats)</span>
                  </div>

                  {seatRows.map((rowSeats, rowIndex) => {
                    const leftSeats = rowSeats.slice(0, leftRowSize);
                    const rightSeats = rowSeats.slice(leftRowSize);

                    const renderSeatButton = (st: any, posInRow: number) => {
                      const isSelected = selectedSeats.some(
                        (s) => s.coachCode === currentCoach.coachCode && s.seatNumber === st.seatNumber
                      );
                      const isAvailable =
                        isSelected ||
                        (!!st.canBookForJourney && st.isAvailable !== false);
                      const isWindowSeat = posInRow === 0 || posInRow === seatsPerRow - 1;
                      const isMiddleSeat = isBroadGauge && posInRow === 1;
                      const seatPosLabel = !isAvailable
                        ? st.occupancyStatus === 'HELD'
                          ? 'Held'
                          : 'Booked'
                        : isWindowSeat
                        ? 'Win'
                        : isMiddleSeat
                        ? 'Mid'
                        : 'Aisle';

                      return (
                        <button
                          key={st.seatNumber}
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => handleSeatClick(st)}
                          title={
                            !isAvailable
                              ? `Seat ${st.seatNumber} is already booked on this segment`
                              : `Seat ${st.seatNumber} (${seatPosLabel})`
                          }
                          className={`h-11 rounded-lg flex flex-col items-center justify-center text-xs font-bold transition-all ${
                            isSelected
                              ? 'bg-emerald-700 text-white border-2 border-emerald-900 shadow-sm scale-105 cursor-pointer'
                              : isAvailable
                              ? 'bg-emerald-50/70 hover:bg-emerald-100 text-emerald-900 border border-emerald-300 cursor-pointer'
                              : 'bg-slate-200 text-slate-400 border border-slate-300 cursor-not-allowed opacity-70 pointer-events-none'
                          }`}
                        >
                          <span className={`font-mono text-xs ${!isAvailable ? 'line-through' : ''}`}>
                            {st.seatNumber}
                          </span>
                          <span className="text-[9px] uppercase font-normal opacity-80">
                            {seatPosLabel}
                          </span>
                        </button>
                      );
                    };

                    return (
                      <div
                        key={`row-${rowIndex}`}
                        className="flex items-center justify-center gap-2 sm:gap-4"
                      >
                        <div
                          className={`grid ${
                            isBroadGauge ? 'grid-cols-3' : 'grid-cols-2'
                          } gap-1.5 sm:gap-2 flex-1 max-w-[230px]`}
                        >
                          {leftSeats.map((st, idx) => renderSeatButton(st, idx))}
                        </div>

                        <div className="w-10 sm:w-14 shrink-0 flex flex-col items-center justify-center text-[10px] font-mono text-slate-400 border-x border-dashed border-slate-200 py-1">
                          <span>R{rowIndex + 1}</span>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 sm:gap-2 flex-1 max-w-[160px]">
                          {rightSeats.map((st, idx) => renderSeatButton(st, leftRowSize + idx))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Selected Seats Summary & Reservation Form */}
              {selectedSeats.length > 0 && (
                <form onSubmit={handleProceedToPayment} className="space-y-4 pt-2">
                  <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="text-emerald-800 font-bold block">
                        Selected Seats ({selectedSeats.length}):
                      </span>
                      <div className="flex items-center gap-1.5 mt-1 flex-wrap">
                        {selectedSeats.map((s) => (
                          <span
                            key={`${s.coachCode}-${s.seatNumber}`}
                            className="px-2 py-0.5 bg-emerald-800 text-white font-mono font-bold rounded text-xs"
                          >
                            {s.coachCode}-{s.seatNumber}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-[11px] text-slate-500 block">
                        Total Fare (incl. ৳20/ticket Service Fee)
                      </span>
                      <strong className="text-base font-extrabold text-emerald-950">
                        {formatPrice(totalSelectedWithFee, currency, locale)}
                      </strong>
                    </div>
                  </div>

                  {/* Passenger Information */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h5 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                          Lead Passenger &amp; NID (NID Required • Max 4 Tickets per NID)
                        </h5>
                        {autofilledBadge && (
                          <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1 animate-pulse">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                            Autofilled
                          </span>
                        )}
                      </div>
                      {isAuthenticated && user && (
                        <button
                          type="button"
                          disabled={autofilling}
                          onClick={() => autofillTrainUser(0, true)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-2xs cursor-pointer disabled:opacity-60"
                          title="Autofill Passenger Name, NID & Contact from your profile"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                          <span>{autofilling ? 'Autofilling...' : 'Autofill My Info'}</span>
                        </button>
                      )}
                    </div>

                    {autofillNote && (
                      <div className="px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-900">
                        {autofillNote}
                      </div>
                    )}

                    {passengers.slice(0, 1).map((p, idx) => (
                      <div
                        key={idx}
                        className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
                      >
                        <div>
                          <label className="block text-[11px] font-bold text-slate-600 mb-1">
                            Lead Passenger Name (Covers {selectedSeats.length} {selectedSeats.length === 1 ? 'Seat' : 'Seats'})
                          </label>
                          <input
                            type="text"
                            value={p.name}
                            onChange={(e) => {
                              const updated = [...passengers];
                              updated[idx].name = e.target.value;
                              setPassengers(updated);
                            }}
                            placeholder="e.g. Mahbubur Rahman"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                          />
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-slate-700 mb-1">
                            Booking Holder NID / Birth Certificate * <span className="text-rose-600">(Required)</span>
                          </label>
                          <input
                            type="text"
                            required
                            value={p.nidNumber}
                            onChange={(e) => {
                              const updated = [...passengers];
                              updated[idx].nidNumber = e.target.value;
                              setPassengers(updated);
                              if (error) setError(null);
                              if (autofillNote) setAutofillNote(null);
                            }}
                            placeholder="Enter 10 or 17 digit NID"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-mono font-semibold focus:outline-none focus:ring-2 focus:ring-emerald-600"
                          />
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Contact details */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Mobile Phone (For SMS Ticket)
                      </label>
                      <input
                        type="tel"
                        required
                        value={contactPhone}
                        onChange={(e) => setContactPhone(e.target.value)}
                        placeholder="+8801819123456"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1">
                        Email Address (For PDF E-Ticket)
                      </label>
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="traveler@example.com"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold"
                      />
                    </div>
                  </div>

                  <div className="pt-2 space-y-3">
                    <button
                      type="submit"
                      disabled={confirming}
                      className="w-full py-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-extrabold text-sm shadow-md shadow-emerald-900/20 transition-all flex items-center justify-center gap-2 active:scale-98 cursor-pointer disabled:opacity-50"
                    >
                      <CreditCard className="w-4 h-4 text-emerald-200" />
                      <span>
                        Proceed to Payment & Checkout ({selectedSeats.length}{' '}
                        {selectedSeats.length === 1 ? 'Seat' : 'Seats'}) &rarr;
                      </span>
                    </button>

                    <div className="flex flex-wrap items-center justify-center gap-2 text-[11px] text-slate-500 text-center">
                      <Lock className="w-3.5 h-3.5 text-emerald-600" />
                      <span>100% Secure SSLCommerz: bKash, Nagad, Rocket, Upay, Cards, Pay at Office</span>
                    </div>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>

      {/* Checkout Authentication Modal */}
      <CheckoutAuthModal
        isOpen={authModalOpen}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingProceed(false);
        }}
        onAuthenticated={() => {
          setAuthModalOpen(false);
          if (pendingProceed) {
            setPendingProceed(false);
            executeProceedToCheckout();
          }
        }}
      />
    </div>
  );
}
