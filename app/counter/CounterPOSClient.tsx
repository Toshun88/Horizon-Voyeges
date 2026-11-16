'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  Bus,
  Ship,
  Train,
  Plane,
  Building2,
  Package,
  FileCheck2,
  CreditCard,
  Printer,
  Lock,
  LogOut,
  Search,
  UserCheck,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  Clock,
  Sparkles,
  Wifi,
  WifiOff,
  ChevronRight,
  ShieldAlert,
  Coins,
  Receipt,
  FileText,
} from 'lucide-react';
import { OpenShiftModal } from '@/components/counter/OpenShiftModal';
import { CloseShiftModal } from '@/components/counter/CloseShiftModal';
import { LockScreenModal } from '@/components/counter/LockScreenModal';
import { PrintTicketModal } from '@/components/counter/PrintTicketModal';
import { LookupRefundModal } from '@/components/counter/LookupRefundModal';

interface CounterPOSClientProps {
  initialState: {
    staff: any;
    activeShift: any | null;
    counters: any[];
    corporateAccounts: any[];
  };
}

export function CounterPOSClient({ initialState }: CounterPOSClientProps) {
  // Global & Shift State
  const [staff, setStaff] = useState(initialState.staff);
  const [activeShift, setActiveShift] = useState(initialState.activeShift);
  const [counters, setCounters] = useState(initialState.counters);
  const [corporateAccounts] = useState(initialState.corporateAccounts);

  // Connection & Lock Screen
  const [isOnline, setIsOnline] = useState(true);
  const [isLocked, setIsLocked] = useState(false);
  const [inactivityTimer, setInactivityTimer] = useState(0);

  // Modals
  const [showOpenShiftModal, setShowOpenShiftModal] = useState(!initialState.activeShift);
  const [showCloseShiftModal, setShowCloseShiftModal] = useState(false);
  const [showLookupModal, setShowLookupModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [printDocumentData, setPrintDocumentData] = useState<any>(null);

  // Active Product Category
  const [activeTab, setActiveTab] = useState<'BUS' | 'LAUNCH' | 'TRAIN' | 'FLIGHT' | 'HOTEL' | 'PACKAGE' | 'VISA' | 'OTHER'>('BUS');

  // Fast Sales Cart / Item Selection
  const [selectedProduct, setSelectedProduct] = useState<any>({
    title: 'Green Line Paribahan (Scania Multi-Axle AC)',
    route: 'Dhaka -> Cox\'s Bazar',
    departureTime: '10:30 PM (Tonight)',
    farePerSeat: 1600,
    availableSeats: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2', 'E1', 'E2'],
    selectedSeats: ['A1'],
  });

  // Seat Lock Timer (5 minutes = 300 seconds)
  const [lockSecondsRemaining, setLockSecondsRemaining] = useState<number>(300);

  // Passenger & Customer Capture
  const [customerPhone, setCustomerPhone] = useState('01711223344');
  const [customerName, setCustomerName] = useState('Mahmudul Hasan');
  const [customerEmail, setCustomerEmail] = useState('mahmudul@example.com');
  const [passengerNid, setPassengerNid] = useState('19942692512345678');
  const [travelerTitle, setTravelerTitle] = useState('MR');
  const [customerLookupMsg, setCustomerLookupMsg] = useState('Verified walk-in customer profile found');

  // Pricing & Discounts
  const [counterServiceFee, setCounterServiceFee] = useState(50);
  const [discountBDT, setDiscountBDT] = useState(0);
  const [discountReason, setDiscountReason] = useState('');
  const [supervisorPinForDiscount, setSupervisorPinForDiscount] = useState('');
  const [requiresSupervisorDiscount, setRequiresSupervisorDiscount] = useState(false);

  // Tender & Payment
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'BKASH_QR' | 'NAGAD_QR' | 'CARD_POS' | 'BANK_TRANSFER' | 'SPLIT' | 'CREDIT'>('CASH');
  const [amountReceivedBDT, setAmountReceivedBDT] = useState<number>(1650);
  const [gatewayRef, setGatewayRef] = useState('');
  const [selectedCorporateAccountId, setSelectedCorporateAccountId] = useState(corporateAccounts[0]?.id || '');

  // Status & Submit
  const [submitting, setSubmitting] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [successBanner, setSuccessBanner] = useState('');

  // 1. Inactivity & Connection Monitor
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    const handleUserActivity = () => setInactivityTimer(0);
    window.addEventListener('mousemove', handleUserActivity);
    window.addEventListener('keydown', handleUserActivity);

    // Auto-lock timer: lock after 5 minutes (300 seconds) of inactivity
    const interval = setInterval(() => {
      setInactivityTimer((prev) => {
        if (prev >= 300 && !isLocked && activeShift) {
          setIsLocked(true);
        }
        return prev + 1;
      });

      // Countdown seat lock timer
      setLockSecondsRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('mousemove', handleUserActivity);
      window.removeEventListener('keydown', handleUserActivity);
      clearInterval(interval);
    };
  }, [isLocked, activeShift]);

  // 2. Keyboard Shortcuts (F1 - F8)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isLocked) return;
      if (e.key === 'F1') {
        e.preventDefault();
        setActiveTab('BUS');
      } else if (e.key === 'F2') {
        e.preventDefault();
        setActiveTab('LAUNCH');
      } else if (e.key === 'F3') {
        e.preventDefault();
        setActiveTab('TRAIN');
      } else if (e.key === 'F4') {
        e.preventDefault();
        setActiveTab('FLIGHT');
      } else if (e.key === 'F5') {
        e.preventDefault();
        setActiveTab('HOTEL');
      } else if (e.key === 'F6') {
        e.preventDefault();
        setActiveTab('PACKAGE');
      } else if (e.key === 'F7') {
        e.preventDefault();
        setShowLookupModal(true);
      } else if (e.key === 'F8') {
        e.preventDefault();
        setShowCloseShiftModal(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLocked]);

  // 3. Customer Search by Phone
  const handlePhoneLookup = async (phoneInput: string) => {
    setCustomerPhone(phoneInput);
    if (phoneInput.trim().length >= 10) {
      try {
        const res = await fetch(`/api/counter/customers/search?phone=${encodeURIComponent(phoneInput.trim())}`);
        const data = await res.json();
        if (data.success && data.customers?.length > 0) {
          const match = data.customers[0];
          setCustomerName(match.name);
          if (match.email) setCustomerEmail(match.email);
          setCustomerLookupMsg(`Matched: ${match.name} (${match.loyaltyPoints || 0} Loyalty Pts)`);
        } else {
          setCustomerLookupMsg('New Walk-In Customer (will auto-create profile)');
        }
      } catch {
        setCustomerLookupMsg('Offline/Search error');
      }
    }
  };

  // Calculations
  const seatCount = selectedProduct?.selectedSeats?.length || 1;
  const baseFareTotal = (selectedProduct?.farePerSeat || 1600) * seatCount;
  const totalAmountDue = Math.max(0, baseFareTotal + counterServiceFee - discountBDT);
  const changeDueBDT = Math.max(0, amountReceivedBDT - totalAmountDue);

  // Fast cash tender buttons
  const setCashTenderExact = () => setAmountReceivedBDT(totalAmountDue);
  const addCashTender = (extra: number) => setAmountReceivedBDT((prev) => prev + extra);

  // Complete Sale Handler
  const handleCompleteSale = async () => {
    if (!activeShift) {
      setErrorBanner('Please open a counter shift before issuing tickets.');
      setShowOpenShiftModal(true);
      return;
    }

    if (paymentMethod === 'CASH' && amountReceivedBDT < totalAmountDue) {
      setErrorBanner(`Tendered cash (৳${amountReceivedBDT}) is less than total due (৳${totalAmountDue}).`);
      return;
    }

    setSubmitting(true);
    setErrorBanner('');
    setSuccessBanner('');

    try {
      const payload = {
        shiftId: activeShift.id,
        bookingType: activeTab,
        item: {
          title: selectedProduct.title,
          route: selectedProduct.route,
          departureTime: selectedProduct.departureTime,
          seats: selectedProduct.selectedSeats,
          farePerSeat: selectedProduct.farePerSeat,
        },
        travelers: [
          {
            title: travelerTitle,
            firstName: customerName.split(' ')[0] || 'Guest',
            lastName: customerName.split(' ').slice(1).join(' ') || 'Traveler',
            nidNumber: passengerNid,
            phone: customerPhone,
          },
        ],
        customer: {
          phone: customerPhone,
          name: customerName,
          email: customerEmail,
        },
        pricing: {
          baseFareBDT: baseFareTotal,
          counterFeeBDT: counterServiceFee,
          discountBDT,
          discountReason,
          supervisorPin: supervisorPinForDiscount || undefined,
          taxBDT: 0,
          totalAmountBDT: totalAmountDue,
        },
        payment: {
          method: paymentMethod,
          amountReceivedBDT: paymentMethod === 'CASH' ? amountReceivedBDT : totalAmountDue,
          gatewayRef: gatewayRef.trim() || undefined,
          corporateAccountId: paymentMethod === 'CREDIT' ? selectedCorporateAccountId : undefined,
        },
      };

      const res = await fetch('/api/counter/sales/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        setSuccessBanner(`Sale completed! PNR: ${data.data.bookingReference} (Sale: ${data.data.saleNumber})`);
        setPrintDocumentData({
          ...data.data,
          operatorName: staff.name,
          counterCode: activeShift.counter?.code,
          branchName: activeShift.branch?.name,
          item: payload.item,
          customerName,
          customerPhone,
        });
        setShowPrintModal(true);

        // Reset cart to next passenger
        setDiscountBDT(0);
        setDiscountReason('');
        setSupervisorPinForDiscount('');
        setRequiresSupervisorDiscount(false);
        setGatewayRef('');
        setLockSecondsRemaining(300);
      } else {
        if (data.requiresSupervisorDiscount) {
          setRequiresSupervisorDiscount(true);
        }
        setErrorBanner(data.error || 'Sale failed');
      }
    } catch (e: any) {
      setErrorBanner(e.message || 'Network error processing sale');
    } finally {
      setSubmitting(false);
    }
  };

  // Popular Route Quick Selection Presets
  const quickPresets = {
    BUS: [
      {
        title: 'Green Line Paribahan (Scania Multi-Axle AC)',
        route: 'Dhaka -> Cox\'s Bazar',
        departureTime: '10:30 PM (Tonight)',
        farePerSeat: 1600,
        availableSeats: ['A1', 'A2', 'B1', 'B2', 'C1', 'C2', 'D1', 'D2'],
      },
      {
        title: 'Hanif Enterprise (Volvo B11R 2+1 Comfort)',
        route: 'Dhaka -> Chattogram',
        departureTime: '08:00 AM (Tomorrow)',
        farePerSeat: 1200,
        availableSeats: ['A1', 'B1', 'C1', 'D1'],
      },
      {
        title: 'Shyamoli Paribahan (Hino 1J AC)',
        route: 'Dhaka -> Sylhet',
        departureTime: '03:30 PM (Today)',
        farePerSeat: 950,
        availableSeats: ['B1', 'B2', 'C1', 'C2'],
      },
    ],
    LAUNCH: [
      {
        title: 'MV Manami (Single AC Executive Cabin)',
        route: 'Dhaka (Sadarghat) -> Barishal',
        departureTime: '09:00 PM (Tonight)',
        farePerSeat: 1400,
        availableSeats: ['CABIN-101', 'CABIN-102', 'CABIN-103'],
      },
      {
        title: 'MV Sundarban 16 (Deluxe Double VIP Suite)',
        route: 'Dhaka -> Patuakhali',
        departureTime: '08:30 PM (Tonight)',
        farePerSeat: 2400,
        availableSeats: ['VIP-1', 'VIP-2'],
      },
    ],
    TRAIN: [
      {
        title: 'Subarna Express (701) - Snigdha AC Chair',
        route: 'Dhaka (Kamalapur) -> Chattogram',
        departureTime: '04:30 PM (Today)',
        farePerSeat: 725,
        availableSeats: ['KA-12', 'KA-14', 'KHA-21'],
      },
      {
        title: 'Cox\'s Bazar Express (813) - AC Berth Cabin',
        route: 'Dhaka -> Cox\'s Bazar',
        departureTime: '11:15 PM (Tonight)',
        farePerSeat: 1520,
        availableSeats: ['GA-1', 'GA-2', 'GHA-4'],
      },
    ],
    FLIGHT: [
      {
        title: 'Biman Bangladesh Airlines (BG 433 Boeing 737)',
        route: 'Dhaka (DAC) -> Cox\'s Bazar (CXB)',
        departureTime: '11:45 AM (Tomorrow)',
        farePerSeat: 4600,
        availableSeats: ['12A', '12B', '14F'],
      },
    ],
    HOTEL: [
      {
        title: 'Sayeman Beach Resort, Cox\'s Bazar (Deluxe Sea View)',
        route: 'Kolotoli Beach, Cox\'s Bazar',
        departureTime: 'Check-in: 02:00 PM',
        farePerSeat: 7500,
        availableSeats: ['ROOM-402'],
      },
    ],
    PACKAGE: [
      {
        title: 'Sajek Valley 3D/2N Cloud Tour Package',
        route: 'Dhaka -> Khagrachhari -> Sajek',
        departureTime: 'Every Thursday Night',
        farePerSeat: 6500,
        availableSeats: ['PKG-01', 'PKG-02'],
      },
    ],
    VISA: [
      {
        title: 'Thailand 60-Day Tourist Visa Processing',
        route: 'Royal Thai Embassy, Dhaka',
        departureTime: 'Processing: 5-7 Working Days',
        farePerSeat: 5500,
        availableSeats: ['APP-01'],
      },
    ],
    OTHER: [
      {
        title: 'Airport Transfer Executive Sedan (Chauffeur)',
        route: 'Gulshan -> Hazrat Shahjalal Airport',
        departureTime: 'On-Demand Dispatch',
        farePerSeat: 1500,
        availableSeats: ['CAR-01'],
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans select-none">
      {/* 1. TOP STATUS & NAVIGATION BAR */}
      <header className="bg-slate-950 border-b border-slate-800 px-4 py-2.5 flex items-center justify-between text-xs sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center font-black text-slate-950 text-sm shadow">
              HV
            </div>
            <div>
              <span className="font-black text-sm tracking-tight text-white block">HORIZON COUNTER</span>
              <span className="text-[10px] text-slate-400">
                {activeShift ? `${activeShift.branch?.name} • ${activeShift.counter?.code}` : 'No Active Shift'}
              </span>
            </div>
          </div>

          <div className="h-5 w-px bg-slate-800 mx-1 hidden sm:block" />

          {/* Connection status */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900 border border-slate-800">
            {isOnline ? (
              <>
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-[11px] text-emerald-400 font-bold">Online</span>
              </>
            ) : (
              <>
                <WifiOff className="w-3.5 h-3.5 text-red-400" />
                <span className="text-[11px] text-red-400 font-bold">Offline (Queued)</span>
              </>
            )}
          </div>
        </div>

        {/* Live Drawer & Quick Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          {activeShift && (
            <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-amber-950/40 border border-amber-800/60 rounded-lg text-amber-300">
              <Coins className="w-4 h-4 text-amber-400" />
              <span>Drawer Cash:</span>
              <span className="font-mono font-bold text-white">
                ৳ {(activeShift.expectedCashPaisa / 100).toLocaleString()}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowLookupModal(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-semibold transition"
          >
            <Search className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden sm:inline">Lookup & Refund [F7]</span>
            <span className="sm:hidden">Lookup</span>
          </button>

          <a
            href="/counter/reports"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-semibold transition"
          >
            <FileText className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Daily Reports</span>
          </a>

          <button
            type="button"
            onClick={() => setIsLocked(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-semibold transition"
          >
            <Lock className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Lock Screen</span>
          </button>

          {activeShift ? (
            <button
              type="button"
              onClick={() => setShowCloseShiftModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-red-950/80 hover:bg-red-900 border border-red-800 text-red-200 rounded-lg font-bold transition"
            >
              <LogOut className="w-3.5 h-3.5 text-red-400" />
              <span>Close Shift [F8]</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowOpenShiftModal(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold transition shadow"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Open Shift</span>
            </button>
          )}
        </div>
      </header>

      {/* 2. KEYBOARD SHORTCUTS BANNER */}
      <div className="bg-slate-950/70 border-b border-slate-800/80 px-4 py-1.5 text-[11px] text-slate-400 flex items-center justify-between overflow-x-auto">
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-bold text-amber-400">SHORTCUTS:</span>
          <span>F1: Bus</span>
          <span>F2: Launch</span>
          <span>F3: Train</span>
          <span>F4: Flight</span>
          <span>F5: Hotel</span>
          <span>F6: Package</span>
          <span>F7: Lookup/Refund</span>
          <span>F8: Close Shift</span>
        </div>
        <div className="shrink-0 text-slate-400 pl-4 font-mono">
          Staff: <span className="font-bold text-white">{staff?.name}</span> ({staff?.employeeCode})
        </div>
      </div>

      {/* ALERTS BANNER */}
      {errorBanner && (
        <div className="bg-red-900/90 text-red-100 px-4 py-2 text-xs flex items-center justify-between font-semibold border-b border-red-700">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-300 shrink-0" />
            <span>{errorBanner}</span>
          </div>
          <button type="button" onClick={() => setErrorBanner('')} className="p-1 hover:bg-red-800 rounded">
            ✕
          </button>
        </div>
      )}

      {successBanner && (
        <div className="bg-emerald-900/90 text-emerald-100 px-4 py-2 text-xs flex items-center justify-between font-semibold border-b border-emerald-700">
          <div className="flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-300 shrink-0" />
            <span>{successBanner}</span>
          </div>
          <button type="button" onClick={() => setSuccessBanner('')} className="p-1 hover:bg-emerald-800 rounded">
            ✕
          </button>
        </div>
      )}

      {/* 3. MAIN WORKSPACE (Split Screen: Left Product/Seats, Right Cart/Tender) */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-0 overflow-y-auto lg:overflow-hidden">
        {/* LEFT COLUMN: Vertical Navigation, Customer Info & Trip Selection (7 Cols) */}
        <div className="lg:col-span-7 xl:col-span-8 p-3 sm:p-4 lg:overflow-y-auto space-y-4 border-r border-slate-800">
          {/* Vertical Tabs Bar */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {[
              { id: 'BUS', label: 'Bus', icon: Bus, shortcut: 'F1' },
              { id: 'LAUNCH', label: 'Launch', icon: Ship, shortcut: 'F2' },
              { id: 'TRAIN', label: 'Train', icon: Train, shortcut: 'F3' },
              { id: 'FLIGHT', label: 'Flight', icon: Plane, shortcut: 'F4' },
              { id: 'HOTEL', label: 'Hotel', icon: Building2, shortcut: 'F5' },
              { id: 'PACKAGE', label: 'Package', icon: Package, shortcut: 'F6' },
              { id: 'VISA', label: 'Visa', icon: FileCheck2, shortcut: '' },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveTab(tab.id as any);
                    const preset = (quickPresets as any)[tab.id]?.[0];
                    if (preset) {
                      setSelectedProduct({
                        ...preset,
                        selectedSeats: [preset.availableSeats[0] || '1'],
                      });
                    }
                  }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs transition shrink-0 ${
                    isActive
                      ? 'bg-amber-500 text-slate-950 shadow-lg font-black'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  <span>{tab.label}</span>
                  {tab.shortcut && (
                    <span className={`text-[10px] ml-1 px-1.5 py-0.2 rounded font-mono ${
                      isActive ? 'bg-amber-600 text-slate-950' : 'bg-slate-900 text-slate-400'
                    }`}>
                      {tab.shortcut}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Quick Route Shortcuts for Active Vertical */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
              Recent & High-Demand {activeTab} Routes
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
              {((quickPresets as any)[activeTab] || []).map((preset: any, idx: number) => {
                const isSelected = selectedProduct?.title === preset.title;
                return (
                  <div
                    key={idx}
                    onClick={() => {
                      setSelectedProduct({
                        ...preset,
                        selectedSeats: [preset.availableSeats[0] || '1'],
                      });
                      setLockSecondsRemaining(300);
                    }}
                    className={`p-3 rounded-xl border cursor-pointer transition text-left ${
                      isSelected
                        ? 'bg-blue-950/60 border-amber-500 shadow-md ring-1 ring-amber-500'
                        : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700'
                    }`}
                  >
                    <div className="font-bold text-xs text-white line-clamp-1">{preset.title}</div>
                    <div className="text-[11px] text-amber-400 font-semibold">{preset.route}</div>
                    <div className="flex justify-between items-center text-[10px] text-slate-400 mt-1 pt-1 border-t border-slate-700/60">
                      <span>{preset.departureTime}</span>
                      <span className="font-bold text-emerald-400 font-mono">৳ {preset.farePerSeat}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Walk-in Customer Capture Section */}
          <div className="bg-slate-800/80 border border-slate-700 p-4 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-300 uppercase flex items-center gap-1.5">
                <UserCheck className="w-4 h-4 text-emerald-400" /> Walk-In Passenger Capture
              </span>
              <span className="text-[11px] text-emerald-400 font-medium">{customerLookupMsg}</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 font-semibold mb-1">
                  Customer Mobile Phone *
                </label>
                <input
                  type="text"
                  value={customerPhone}
                  onChange={(e) => handlePhoneLookup(e.target.value)}
                  placeholder="01711223344"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 font-semibold mb-1">
                  Passenger Full Name *
                </label>
                <div className="flex gap-1.5">
                  <select
                    value={travelerTitle}
                    onChange={(e) => setTravelerTitle(e.target.value)}
                    className="px-2 py-2 bg-slate-900 border border-slate-700 rounded-lg text-xs text-white"
                  >
                    <option value="MR">MR</option>
                    <option value="MS">MS</option>
                    <option value="MRS">MRS</option>
                  </select>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Full Name"
                    className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white focus:ring-2 focus:ring-amber-500 focus:outline-none"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] text-slate-400 font-semibold mb-1">
                  National ID / Passport *
                </label>
                <input
                  type="text"
                  value={passengerNid}
                  onChange={(e) => setPassengerNid(e.target.value)}
                  placeholder="NID 10/17 Digits"
                  className="w-full px-3 py-2 bg-slate-900 border border-slate-700 rounded-lg text-sm text-white font-mono focus:ring-2 focus:ring-amber-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Interactive Seat / Cabin Selector */}
          <div className="bg-slate-800/80 border border-slate-700 p-4 rounded-2xl space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-sm text-white">{selectedProduct?.title}</h3>
                <span className="text-xs text-amber-400 font-semibold">{selectedProduct?.route}</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-900 px-3 py-1.5 rounded-xl border border-slate-700 text-xs font-mono">
                <Clock className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
                <span className="text-slate-400">Hold TTL:</span>
                <span className="font-bold text-amber-400">
                  {Math.floor(lockSecondsRemaining / 60)}:
                  {(lockSecondsRemaining % 60).toString().padStart(2, '0')}
                </span>
              </div>
            </div>

            {/* Clickable Seats */}
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase mb-2 block">
                Select Seat / Berth / Cabin:
              </span>
              <div className="flex flex-wrap gap-2">
                {(selectedProduct?.availableSeats || []).map((seat: string) => {
                  const isSelected = selectedProduct?.selectedSeats?.includes(seat);
                  return (
                    <button
                      key={seat}
                      type="button"
                      onClick={() => {
                        let updated = [...(selectedProduct.selectedSeats || [])];
                        if (updated.includes(seat)) {
                          if (updated.length > 1) {
                            updated = updated.filter((s) => s !== seat);
                          }
                        } else {
                          // Bangladesh Railway & BRTA 4-ticket max rule
                          if (updated.length < 4) {
                            updated.push(seat);
                          }
                        }
                        setSelectedProduct({ ...selectedProduct, selectedSeats: updated });
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-mono font-bold transition ${
                        isSelected
                          ? 'bg-emerald-500 text-slate-950 ring-2 ring-emerald-300 scale-105'
                          : 'bg-slate-900 hover:bg-slate-700 text-slate-200 border border-slate-700'
                      }`}
                    >
                      {seat}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-slate-400 mt-2">
                * Concurrency-safe lock active. Max 4 seats per NID per journey strictly enforced.
              </p>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Order Summary, Pricing & Payment Tender (5 Cols) */}
        <div className="lg:col-span-5 xl:col-span-4 p-3 sm:p-4 bg-slate-950 flex flex-col justify-between lg:overflow-y-auto space-y-4">
          <div className="space-y-4">
            {/* Header / Sale Info */}
            <div className="pb-3 border-b border-slate-800 flex justify-between items-center">
              <div>
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Active Cart & Tender</span>
                <span className="font-bold text-sm text-white">
                  {seatCount}x {activeTab} Ticket(s)
                </span>
              </div>
              <span className="text-xs px-2.5 py-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-lg font-mono">
                Seats: {selectedProduct?.selectedSeats?.join(', ')}
              </span>
            </div>

            {/* Price Breakdown */}
            <div className="bg-slate-900 p-3.5 rounded-2xl border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Base Fare ({seatCount} seat @ ৳{selectedProduct?.farePerSeat}):</span>
                <span className="font-mono text-white">৳ {baseFareTotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Counter Service Charge:</span>
                <span className="font-mono text-white">৳ {counterServiceFee}</span>
              </div>

              {discountBDT > 0 && (
                <div className="flex justify-between text-amber-400">
                  <span>Authorized Discount:</span>
                  <span className="font-mono font-bold">- ৳ {discountBDT.toLocaleString()}</span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-sm">
                <span className="font-bold text-slate-200 uppercase">Net Payable Due:</span>
                <span className="text-xl font-black text-amber-400 font-mono">
                  ৳ {totalAmountDue.toLocaleString()}
                </span>
              </div>
            </div>

            {/* Discount with Reason & Approval */}
            <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 space-y-2">
              <div className="flex justify-between items-center text-xs">
                <span className="text-slate-400 font-semibold">Special Discount (BDT):</span>
                <input
                  type="number"
                  min="0"
                  max={baseFareTotal}
                  value={discountBDT || ''}
                  placeholder="0"
                  onChange={(e) => setDiscountBDT(Math.max(0, parseInt(e.target.value, 10) || 0))}
                  className="w-24 px-2 py-1 bg-slate-950 border border-slate-700 rounded text-right text-amber-400 font-mono font-bold text-xs"
                />
              </div>

              {discountBDT > 0 && (
                <div className="space-y-1.5 pt-1">
                  <input
                    type="text"
                    required
                    placeholder="Mandatory Discount Reason (e.g. Senior Citizen / VIP Referral)"
                    value={discountReason}
                    onChange={(e) => setDiscountReason(e.target.value)}
                    className="w-full px-2.5 py-1 text-xs bg-slate-950 border border-slate-700 rounded text-white"
                  />
                  {(requiresSupervisorDiscount || (discountBDT / baseFareTotal) * 100 > 5) && (
                    <div className="p-2 bg-red-950/60 border border-red-800 rounded text-xs space-y-1">
                      <span className="text-red-300 font-bold block flex items-center gap-1">
                        <ShieldAlert className="w-3.5 h-3.5" /> Supervisor PIN Required (&gt;5% Discount)
                      </span>
                      <input
                        type="password"
                        maxLength={6}
                        placeholder="Supervisor 4-digit PIN"
                        value={supervisorPinForDiscount}
                        onChange={(e) => setSupervisorPinForDiscount(e.target.value)}
                        className="w-full px-2 py-1 text-xs bg-slate-900 border border-red-700 rounded text-center tracking-widest font-mono text-white"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-2">
              <span className="text-xs font-bold text-slate-400 uppercase block">Payment Method</span>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                {[
                  { id: 'CASH', label: 'Cash' },
                  { id: 'BKASH_QR', label: 'bKash QR' },
                  { id: 'NAGAD_QR', label: 'Nagad QR' },
                  { id: 'CARD_POS', label: 'Card POS' },
                  { id: 'BANK_TRANSFER', label: 'Bank Tran' },
                  { id: 'SPLIT', label: 'Split' },
                  { id: 'CREDIT', label: 'Corporate' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setPaymentMethod(m.id as any);
                      if (m.id === 'CASH') setAmountReceivedBDT(totalAmountDue);
                    }}
                    className={`py-2 px-1 text-center rounded-xl text-xs font-bold transition ${
                      paymentMethod === m.id
                        ? 'bg-amber-500 text-slate-950 font-black shadow'
                        : 'bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Tender Amount / Change Calculator for CASH */}
            {paymentMethod === 'CASH' && (
              <div className="bg-slate-900 p-3.5 rounded-2xl border border-slate-800 space-y-3">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-400 font-bold uppercase">Cash Tendered:</span>
                  <input
                    type="number"
                    min="0"
                    value={amountReceivedBDT || ''}
                    onChange={(e) => setAmountReceivedBDT(parseInt(e.target.value, 10) || 0)}
                    className="w-32 px-3 py-1.5 bg-slate-950 border border-slate-700 rounded-lg text-right font-mono font-bold text-base text-white focus:ring-1 focus:ring-amber-500"
                  />
                </div>

                {/* Fast Tender Multiplier Buttons */}
                <div className="flex gap-1.5 justify-end">
                  <button
                    type="button"
                    onClick={setCashTenderExact}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[11px] font-bold text-slate-300"
                  >
                    Exact
                  </button>
                  <button
                    type="button"
                    onClick={() => addCashTender(500)}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[11px] font-bold text-slate-300"
                  >
                    +৳500
                  </button>
                  <button
                    type="button"
                    onClick={() => addCashTender(1000)}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[11px] font-bold text-slate-300"
                  >
                    +৳1000
                  </button>
                  <button
                    type="button"
                    onClick={() => addCashTender(2000)}
                    className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 rounded text-[11px] font-bold text-slate-300"
                  >
                    +৳2000
                  </button>
                </div>

                {/* Change Due Display */}
                <div className="pt-2 border-t border-slate-800 flex justify-between items-center">
                  <span className="text-xs font-bold text-emerald-400 uppercase">Change Due:</span>
                  <span className="text-lg font-black text-emerald-400 font-mono">
                    ৳ {changeDueBDT.toLocaleString()}
                  </span>
                </div>
              </div>
            )}

            {/* Corporate Account Selector */}
            {paymentMethod === 'CREDIT' && (
              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-2">
                <label className="block text-xs font-bold text-slate-300 uppercase">
                  Select Corporate Account:
                </label>
                <select
                  value={selectedCorporateAccountId}
                  onChange={(e) => setSelectedCorporateAccountId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs text-white"
                >
                  {corporateAccounts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.companyName} (Avail: ৳
                      {(
                        (Number(c.creditLimitPaisa) - Number(c.usedCreditPaisa)) /
                        100
                      ).toLocaleString()}
                      )
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Electronic / POS Reference Input */}
            {['BKASH_QR', 'NAGAD_QR', 'CARD_POS', 'BANK_TRANSFER', 'SPLIT'].includes(paymentMethod) && (
              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800 space-y-2">
                <label className="block text-xs font-bold text-slate-300 uppercase">
                  {paymentMethod.includes('QR')
                    ? 'MFS TrxID / Wallet Number:'
                    : paymentMethod === 'CARD_POS'
                    ? 'POS Terminal Approval Code / RRN:'
                    : 'Bank Deposit Slip / Voucher #:'}
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BL991A827 or POS-8812"
                  value={gatewayRef}
                  onChange={(e) => setGatewayRef(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-xs font-mono text-white"
                />
              </div>
            )}
          </div>

          {/* 4. FAST SUBMIT & PRINT ACTION */}
          <div className="pt-4 border-t border-slate-800">
            <button
              type="button"
              disabled={submitting}
              onClick={handleCompleteSale}
              className="w-full py-4 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-slate-950 rounded-2xl font-black text-sm uppercase tracking-wider shadow-xl transition flex items-center justify-center gap-2"
            >
              <Printer className="w-5 h-5" />
              {submitting ? 'Issuing Ticket...' : 'Complete Sale & Print [Enter]'}
            </button>
          </div>
        </div>
      </div>

      {/* MODALS */}
      <OpenShiftModal
        isOpen={showOpenShiftModal}
        counters={counters}
        onOpenShift={async (params) => {
          const res = await fetch('/api/counter/shifts/open', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(params),
          });
          const data = await res.json();
          if (data.success) {
            setActiveShift(data.data);
            setShowOpenShiftModal(false);
          }
          return data;
        }}
      />

      {activeShift && (
        <CloseShiftModal
          isOpen={showCloseShiftModal}
          onClose={() => setShowCloseShiftModal(false)}
          shiftData={{
            id: activeShift.id,
            counterName: activeShift.counter?.name || 'Assigned Counter',
            branchName: activeShift.branch?.name || 'Branch Office',
            openingCashBDT: (activeShift.openingCashPaisa || 0) / 100,
            expectedCashBDT: (activeShift.expectedCashPaisa || 0) / 100,
          }}
          onCloseShift={async (params) => {
            const res = await fetch('/api/counter/shifts/close', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(params),
            });
            const data = await res.json();
            if (data.success) {
              setActiveShift(null);
              setShowCloseShiftModal(false);
              setShowOpenShiftModal(true);
            }
            return data;
          }}
        />
      )}

      <LockScreenModal
        isLocked={isLocked}
        staffName={staff?.name || 'Staff User'}
        onUnlock={async (pin) => {
          const res = await fetch('/api/counter/auth/verify-pin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ pin, type: 'UNLOCK' }),
          });
          const data = await res.json();
          if (data.success) {
            setIsLocked(false);
          }
          return data;
        }}
        onSignOut={() => {
          window.location.href = '/api/auth/logout';
        }}
      />

      <LookupRefundModal
        isOpen={showLookupModal}
        onClose={() => setShowLookupModal(false)}
        onReprintSuccess={(doc) => {
          setPrintDocumentData(doc);
          setShowPrintModal(true);
        }}
        onRefundSuccess={(summary) => {
          setSuccessBanner(`Refund processed: Credit Note ${summary.creditNoteNumber}`);
        }}
      />

      {printDocumentData && (
        <PrintTicketModal
          isOpen={showPrintModal}
          onClose={() => setShowPrintModal(false)}
          documentData={printDocumentData}
          onReprint={async (reason) => {
            const res = await fetch('/api/counter/tickets/reprint', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                bookingReference: printDocumentData.bookingReference,
                reason,
              }),
            });
            const data = await res.json();
            if (data.success) {
              setPrintDocumentData({
                ...printDocumentData,
                watermark: 'DUPLICATE COPY',
              });
            }
          }}
        />
      )}
    </div>
  );
}
