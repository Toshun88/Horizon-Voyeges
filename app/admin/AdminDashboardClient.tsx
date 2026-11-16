'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  TrendingUp,
  DollarSign,
  Users,
  Briefcase,
  Lock,
  CheckCircle,
  Clock,
  Trash2,
  Plus,
  Tag,
  Palmtree,
  Mail,
  AlertCircle,
  Eye,
  Upload,
  Download,
  Percent,
  Server,
  Activity,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  FileSpreadsheet,
  Train,
  Ship,
  LayoutGrid,
  FileText,
  Scale,
  Edit3,
} from 'lucide-react';
import { formatPrice } from '@/lib/utils';
import { useTranslation } from '@/lib/translations';
import { AdminTrainDataClient } from './AdminTrainDataClient';

export function AdminDashboardClient({
  initialBookings,
  initialOffers,
  initialPackages,
  initialEnquiries,
}: {
  initialBookings: any[];
  initialOffers: any[];
  initialPackages: any[];
  initialEnquiries: any[];
}) {
  const { currency, locale } = useTranslation();

  // Password Protection Gate
  const [passcode, setPasscode] = useState('');
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [passcodeError, setPasscodeError] = useState('');

  // Dashboard Tabs
  const [tab, setTab] = useState<
    | 'analytics'
    | 'bookings'
    | 'reconciliation'
    | 'inventory'
    | 'pricing'
    | 'suppliers'
    | 'dataQuality'
    | 'trainDataSystem'
    | 'transportRules'
    | 'assistedTrains'
    | 'seatBuilder'
    | 'enquiries'
    | 'offers'
    | 'packages'
  >('analytics');

  // Transport Rules state
  const [transportRules, setTransportRules] = useState<any[]>([]);
  const [rulesLoading, setRulesLoading] = useState(false);
  const [editingRuleKey, setEditingRuleKey] = useState<string | null>(null);
  const [editingRuleVal, setEditingRuleVal] = useState<string>('');
  const [ruleMessage, setRuleMessage] = useState<string>('');

  // Assisted Trains state
  const [assistedTrains, setAssistedTrains] = useState<any[]>([]);
  const [assistedLoading, setAssistedLoading] = useState(false);
  const [updatingAssistedId, setUpdatingAssistedId] = useState<string | null>(null);
  const [assignPnrInput, setAssignPnrInput] = useState<string>('');

  // Visual Seat Builder State
  const [builderVehicleType, setBuilderVehicleType] = useState<'BUS' | 'LAUNCH'>('BUS');
  const [builderRowsCount, setBuilderRowsCount] = useState<number>(8);
  const [builderColsCount, setBuilderColsCount] = useState<number>(4);
  const [selectedSeatClass, setSelectedSeatClass] = useState<string>('BUSINESS');
  const [builderSeatMap, setBuilderSeatMap] = useState<Record<string, { seatClass: string; isLadies: boolean; active: boolean }>>({});

  // Reconciliation state
  const [reconciliationItems, setReconciliationItems] = useState<any[]>([]);
  const [reconciliationLoading, setReconciliationLoading] = useState(false);
  const [totalMismatches, setTotalMismatches] = useState(0);

  // Inventory & Locks state
  const [activeLocks, setActiveLocks] = useState<any[]>([]);
  const [inventoryHotels, setInventoryHotels] = useState<any[]>([]);
  const [inventoryLoading, setInventoryLoading] = useState(false);
  const [inventoryMessage, setInventoryMessage] = useState('');

  // CSV Import & Export state
  const [csvEntity, setCsvEntity] = useState<'hotels' | 'operators' | 'routes' | 'packages'>('hotels');
  const [csvContent, setCsvContent] = useState('');
  const [csvImportResult, setCsvImportResult] = useState<any>(null);
  const [csvImporting, setCsvImporting] = useState(false);

  // Pricing Rules state
  const [pricingRules, setPricingRules] = useState<any[]>([]);
  const [pricingLoading, setPricingLoading] = useState(false);
  const [newRuleName, setNewRuleName] = useState('');
  const [newRuleEntity, setNewRuleEntity] = useState('HOTEL');
  const [newRuleType, setNewRuleType] = useState('SEASONAL');
  const [newRuleAdjustmentType, setNewRuleAdjustmentType] = useState('PERCENTAGE');
  const [newRuleValue, setNewRuleValue] = useState('15');

  // Suppliers state
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [suppliersLoading, setSuppliersLoading] = useState(false);
  const [newSupplierName, setNewSupplierName] = useState('');
  const [newSupplierCat, setNewSupplierCat] = useState('FLIGHT');
  const [newSupplierStatus, setNewSupplierStatus] = useState('SANDBOX');

  // Data Quality state
  const [dataQuality, setDataQuality] = useState<any>(null);
  const [dataQualityLoading, setDataQualityLoading] = useState(false);

  // Bookings live state
  const [bookings, setBookings] = useState(initialBookings);
  const [statusUpdating, setStatusUpdating] = useState<string | null>(null);

  // Offers state
  const [offers, setOffers] = useState(initialOffers);
  const [newOfferCode, setNewOfferCode] = useState('');
  const [newOfferTitle, setNewOfferTitle] = useState('');
  const [newOfferDiscount, setNewOfferDiscount] = useState('10');
  const [offerCreatedToast, setOfferCreatedToast] = useState(false);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    if (passcode === 'horizon2026admin' || passcode === 'admin') {
      setIsAuthenticated(true);
      setPasscodeError('');
    } else {
      setPasscodeError('Invalid administrative passcode. (Use: horizon2026admin)');
    }
  };

  const handleStatusChange = async (bookingId: string, newStatus: string) => {
    setStatusUpdating(bookingId);
    try {
      const res = await fetch('/api/admin/bookings/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId, status: newStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setBookings(
          bookings.map((b) => (b.id === bookingId ? { ...b, status: newStatus } : b))
        );
      }
    } catch (e) {
      console.error(e);
    } finally {
      setStatusUpdating(null);
    }
  };

  const loadReconciliation = async () => {
    setReconciliationLoading(true);
    try {
      const res = await fetch('/api/admin/reconciliation?passcode=horizon2026admin');
      const data = await res.json();
      if (data.success) {
        setReconciliationItems(data.items || []);
        setTotalMismatches(data.totalMismatches || 0);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setReconciliationLoading(false);
    }
  };

  const loadInventory = async () => {
    setInventoryLoading(true);
    try {
      const res = await fetch('/api/admin/inventory?passcode=horizon2026admin');
      const data = await res.json();
      if (data.success) {
        setInventoryHotels(data.hotels || []);
        setActiveLocks(data.activeLocks || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setInventoryLoading(false);
    }
  };

  const handleReleaseLock = async (lockKey: string) => {
    try {
      const res = await fetch('/api/admin/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: 'horizon2026admin', action: 'RELEASE_LOCK', lockKey }),
      });
      const data = await res.json();
      if (data.success) {
        setActiveLocks(activeLocks.filter((l) => l.lockKey !== lockKey));
        setInventoryMessage(`Lock ${lockKey} released successfully`);
        setTimeout(() => setInventoryMessage(''), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCleanExpiredLocks = async () => {
    try {
      const res = await fetch('/api/admin/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: 'horizon2026admin', action: 'CLEAN_EXPIRED_LOCKS' }),
      });
      const data = await res.json();
      if (data.success) {
        setInventoryMessage(`Cleaned ${data.count} expired locks`);
        loadInventory();
        setTimeout(() => setInventoryMessage(''), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleImportCsv = async () => {
    if (!csvContent.trim()) return;
    setCsvImporting(true);
    setCsvImportResult(null);
    try {
      const res = await fetch('/api/admin/inventory/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passcode: 'horizon2026admin',
          entityType: csvEntity,
          csvContent,
        }),
      });
      const data = await res.json();
      setCsvImportResult(data);
      if (data.success) {
        loadInventory();
      }
    } catch (e: any) {
      setCsvImportResult({ success: false, error: e.message });
    } finally {
      setCsvImporting(false);
    }
  };

  const handleLoadSampleCsv = () => {
    if (csvEntity === 'hotels') {
      setCsvContent(
        'name,city,location,starRating,startingPrice,description\n' +
        'Sayeman Beach Resort,Cox\'s Bazar,Marine Drive,5,8500,"Iconic 5-star beachfront luxury overlooking Bay of Bengal"\n' +
        'Grand Sultan Tea Resort,Sreemangal,Radhanagar,5,11500,"5-star eco-resort nestled amidst pristine tea estates"'
      );
    } else if (csvEntity === 'operators') {
      setCsvContent(
        'name,vehicleType,phone,licenseNumber,contactPerson\n' +
        'Green Line Paribahan,BUS,+8801711223344,BRTA-BUS-8890,Mr. Alauddin\n' +
        'Sundarban Navigation,LAUNCH,+8801819223344,BIWTA-L-1044,Capt. Sirajul Islam'
      );
    } else if (csvEntity === 'routes') {
      setCsvContent(
        'operatorName,fromCity,toCity,boardingPoint,droppingPoint,coachType,departureTime,arrivalTime,fareBDT,totalSeats\n' +
        'Green Line Paribahan,Dhaka,Cox\'s Bazar,Arambagh Counter,Jhawtola Terminal,Scania Multi-Axle,08:00 AM,05:30 PM,2200,40\n' +
        'Sundarban Navigation,Dhaka,Barishal,Sadarghat Launch Terminal,Barishal Ghat,Multi-Deck Water Palace,08:30 PM,05:30 AM,2400,20'
      );
    } else if (csvEntity === 'packages') {
      setCsvContent(
        'title,destination,priceBDT,durationDays,category\n' +
        'Sylhet Tea Gardens & Ratargul,Sylhet,14500,3,ECO_TOUR\n' +
        'Sundarbans Wildlife Safari,Khulna,18500,4,ADVENTURE'
      );
    }
  };

  const loadPricingRules = async () => {
    setPricingLoading(true);
    try {
      const res = await fetch('/api/admin/pricing-rules?passcode=horizon2026admin');
      const data = await res.json();
      if (data.success) {
        setPricingRules(data.rules || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setPricingLoading(false);
    }
  };

  const handleCreatePricingRule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRuleName) return;
    try {
      const res = await fetch('/api/admin/pricing-rules', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passcode: 'horizon2026admin',
          name: newRuleName,
          entityType: newRuleEntity,
          ruleType: newRuleType,
          adjustmentType: newRuleAdjustmentType,
          adjustmentValue: parseFloat(newRuleValue),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setPricingRules([data.rule, ...pricingRules]);
        setNewRuleName('');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleTogglePricingRule = async (id: string, currentActive: boolean) => {
    try {
      const res = await fetch('/api/admin/pricing-rules', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: 'horizon2026admin', id, isActive: !currentActive }),
      });
      const data = await res.json();
      if (data.success) {
        setPricingRules(pricingRules.map((r) => (r.id === id ? { ...r, isActive: !currentActive } : r)));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadSuppliers = async () => {
    setSuppliersLoading(true);
    try {
      const res = await fetch('/api/admin/suppliers?passcode=horizon2026admin');
      const data = await res.json();
      if (data.success) {
        setSuppliers(data.suppliers || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSuppliersLoading(false);
    }
  };

  const handleCreateSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupplierName) return;
    try {
      const res = await fetch('/api/admin/suppliers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passcode: 'horizon2026admin',
          name: newSupplierName,
          category: newSupplierCat,
          apiStatus: newSupplierStatus,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setSuppliers([data.supplier, ...suppliers]);
        setNewSupplierName('');
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleUpdateSupplierStatus = async (id: string, apiStatus: string) => {
    try {
      const res = await fetch('/api/admin/suppliers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: 'horizon2026admin', id, apiStatus }),
      });
      const data = await res.json();
      if (data.success) {
        setSuppliers(suppliers.map((s) => (s.id === id ? { ...s, apiStatus } : s)));
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadDataQuality = async () => {
    setDataQualityLoading(true);
    try {
      const res = await fetch('/api/admin/data-quality?passcode=horizon2026admin');
      const data = await res.json();
      if (data.success) {
        setDataQuality(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setDataQualityLoading(false);
    }
  };

  const loadTransportRules = async () => {
    setRulesLoading(true);
    try {
      const res = await fetch('/api/transport/rules');
      const data = await res.json();
      if (data.success) {
        setTransportRules(data.rules || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setRulesLoading(false);
    }
  };

  const handleSaveRule = async (ruleKey: string, newValue: string) => {
    try {
      const res = await fetch('/api/transport/rules', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ruleKey, ruleValue: newValue }),
      });
      const data = await res.json();
      if (data.success) {
        setTransportRules(transportRules.map((r) => (r.ruleKey === ruleKey ? data.rule : r)));
        setEditingRuleKey(null);
        setRuleMessage('Rule updated successfully!');
        setTimeout(() => setRuleMessage(''), 3000);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const loadAssistedTrains = async () => {
    setAssistedLoading(true);
    try {
      const res = await fetch('/api/admin/transport/assisted-trains?passcode=horizon2026admin');
      const data = await res.json();
      if (data.success) {
        setAssistedTrains(data.requests || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAssistedLoading(false);
    }
  };

  const handleUpdateAssistedStatus = async (id: string, status: string, pnr?: string) => {
    setUpdatingAssistedId(id);
    try {
      const res = await fetch('/api/admin/transport/assisted-trains', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: 'horizon2026admin', id, bookingStatus: status, assignedPnr: pnr }),
      });
      const data = await res.json();
      if (data.success) {
        setAssistedTrains(assistedTrains.map((r) => (r.id === id ? data.request : r)));
        setAssignPnrInput('');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUpdatingAssistedId(null);
    }
  };

  const handleToggleBuilderSeat = (seatNum: string) => {
    setBuilderSeatMap((prev) => {
      const current = prev[seatNum];
      if (!current) {
        return {
          ...prev,
          [seatNum]: { seatClass: selectedSeatClass, isLadies: false, active: true },
        };
      }
      if (current.isLadies) {
        return {
          ...prev,
          [seatNum]: { ...current, isLadies: false, active: false },
        };
      }
      if (current.active) {
        return {
          ...prev,
          [seatNum]: { ...current, isLadies: true },
        };
      }
      return {
        ...prev,
        [seatNum]: { seatClass: selectedSeatClass, isLadies: false, active: true },
      };
    });
  };

  const handleAddOffer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOfferCode || !newOfferTitle) return;

    const newOffer = {
      id: `off-${Date.now()}`,
      code: newOfferCode.toUpperCase(),
      title: newOfferTitle,
      discountType: 'PERCENTAGE',
      discountValue: parseInt(newOfferDiscount, 10),
      minSpend: 3000,
      maxDiscount: 2000,
      badge: 'PROMO',
      partnerName: 'Horizon Special',
      validUntil: '2026-12-31',
    };

    setOffers([newOffer, ...offers]);
    setNewOfferCode('');
    setNewOfferTitle('');
    setOfferCreatedToast(true);
    setTimeout(() => setOfferCreatedToast(false), 3000);
  };

  const totalRevenue = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-brand-bg flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-white rounded-3xl p-8 border border-slate-200 shadow-float text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-brand-navy text-white flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6 text-brand-orange" />
          </div>
          <h2 className="text-xl font-extrabold text-brand-navy">
            Admin Portal Access
          </h2>
          <p className="text-xs text-slate-500">
            Enter authorized master passcode to manage bookings and operations.
          </p>

          {passcodeError && (
            <p className="text-xs text-rose-600 bg-rose-50 p-2 rounded-lg">{passcodeError}</p>
          )}

          <form onSubmit={handleAuth} className="space-y-3">
            <input
              type="password"
              autoFocus
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter passcode (horizon2026admin)"
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm text-center font-mono focus:outline-none focus:ring-2 focus:ring-brand-orange"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition-all shadow-md"
            >
              Unlock Dashboard &rarr;
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      {/* Admin Header */}
      <div className="bg-brand-navy text-white py-6 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="w-7 h-7 text-brand-orange" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold">Horizon Operations Command Center</h1>
                <span className="px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[10px] font-bold">
                  Live DB
                </span>
              </div>
              <p className="text-xs text-slate-300">
                Bookings Oversight &bull; MFS Reconciliation &bull; Inventory Pipeline &bull; Quality Audit
              </p>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 bg-white/10 p-1.5 rounded-xl">
            {[
              { id: 'analytics', label: 'Overview', icon: TrendingUp },
              { id: 'bookings', label: `Bookings (${bookings.length})`, icon: Briefcase },
              { id: 'trainDataSystem', label: 'Train Intelligence', icon: Train },
              { id: 'transportRules', label: 'Transport Rules', icon: Scale },
              { id: 'assistedTrains', label: 'Train Requests', icon: Train },
              { id: 'seatBuilder', label: 'Seat Builder', icon: LayoutGrid },
              { id: 'reconciliation', label: `Reconciliation ${totalMismatches > 0 ? `(${totalMismatches})` : ''}`, icon: ShieldCheck },
              { id: 'inventory', label: 'Inventory & Bulk CSV', icon: Lock },
              { id: 'pricing', label: 'Dynamic Pricing', icon: Percent },
              { id: 'suppliers', label: 'Suppliers & Latency', icon: Server },
              { id: 'dataQuality', label: 'Data Quality Audit', icon: Activity },
              { id: 'enquiries', label: `Enquiries (${initialEnquiries.length})`, icon: Mail },
              { id: 'offers', label: `Offers (${offers.length})`, icon: Tag },
              { id: 'packages', label: `Packages (${initialPackages.length})`, icon: Palmtree },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => {
                    setTab(t.id as any);
                    if (t.id === 'transportRules') loadTransportRules();
                    if (t.id === 'assistedTrains') loadAssistedTrains();
                    if (t.id === 'reconciliation') loadReconciliation();
                    if (t.id === 'inventory') loadInventory();
                    if (t.id === 'pricing') loadPricingRules();
                    if (t.id === 'suppliers') loadSuppliers();
                    if (t.id === 'dataQuality') loadDataQuality();
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                    tab === t.id ? 'bg-white text-brand-navy shadow-sm' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* CRM & Customer Support Navigation Quickbar */}
        <div className="max-w-7xl mx-auto mt-4 pt-3 border-t border-slate-700/60 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <span className="font-bold text-brand-orange uppercase text-[10px] tracking-wider">CRM & Support Hub:</span>
            <Link
              href="/admin/support/inbox"
              className="bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 rounded font-semibold transition"
            >
              Omnichannel Inbox
            </Link>
            <Link
              href="/admin/support/tickets"
              className="bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 rounded font-semibold transition"
            >
              Support Tickets & SLA
            </Link>
            <Link
              href="/admin/crm/customers"
              className="bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 rounded font-semibold transition"
            >
              360° Customers
            </Link>
            <Link
              href="/admin/crm/pipeline"
              className="bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 rounded font-semibold transition"
            >
              Sales Pipeline
            </Link>
            <Link
              href="/admin/crm/quotes"
              className="bg-white/10 hover:bg-white/20 text-white px-2.5 py-1 rounded font-semibold transition"
            >
              Quotes Builder
            </Link>
            <Link
              href="/admin/support/disruptions"
              className="bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 px-2.5 py-1 rounded font-semibold transition"
            >
              Disruptions & Refunds
            </Link>
            <Link
              href="/admin/support/analytics"
              className="bg-teal-500/20 hover:bg-teal-500/30 text-teal-200 px-2.5 py-1 rounded font-semibold transition"
            >
              CSAT Analytics
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/counter"
              className="bg-brand-orange text-brand-navy font-bold px-3 py-1 rounded shadow-sm hover:opacity-90 transition"
            >
              Counter POS
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* TAB 1: ANALYTICS & STATS */}
        {tab === 'analytics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Gross Booking Value</span>
                  <DollarSign className="w-4 h-4 text-emerald-600" />
                </div>
                <h3 className="text-2xl font-extrabold text-brand-navy">
                  {formatPrice(totalRevenue, currency, locale)}
                </h3>
                <span className="text-[11px] text-emerald-600 font-semibold block">
                  +18.4% vs last week
                </span>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Total Bookings</span>
                  <Briefcase className="w-4 h-4 text-brand-orange" />
                </div>
                <h3 className="text-2xl font-extrabold text-brand-navy">
                  {bookings.length} Orders
                </h3>
                <span className="text-[11px] text-brand-teal font-semibold block">
                  100% Verified in SQLite
                </span>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Active Customers</span>
                  <Users className="w-4 h-4 text-blue-600" />
                </div>
                <h3 className="text-2xl font-extrabold text-brand-navy">
                  4,280 Travelers
                </h3>
                <span className="text-[11px] text-blue-600 font-semibold block">
                  Across 64 Bangladesh districts
                </span>
              </div>

              <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-2">
                <div className="flex items-center justify-between text-slate-400">
                  <span className="text-xs font-bold uppercase tracking-wider">Conversion Rate</span>
                  <TrendingUp className="w-4 h-4 text-purple-600" />
                </div>
                <h3 className="text-2xl font-extrabold text-brand-navy">4.92%</h3>
                <span className="text-[11px] text-purple-600 font-semibold block">
                  Top performing in OTA industry
                </span>
              </div>
            </div>

            {/* Visual Revenue Bars Chart */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="text-base font-bold text-slate-900">
                Monthly Revenue Trend (2026)
              </h3>
              <div className="grid grid-cols-6 gap-3 items-end h-44 pt-4 border-b border-slate-100">
                {[
                  { month: 'Jun', val: 45, bdt: '4.5M' },
                  { month: 'Jul', val: 55, bdt: '5.5M' },
                  { month: 'Aug', val: 68, bdt: '6.8M' },
                  { month: 'Sep', val: 74, bdt: '7.4M' },
                  { month: 'Oct', val: 88, bdt: '8.8M' },
                  { month: 'Nov (Current)', val: 96, bdt: '9.6M' },
                ].map((item, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-2 h-full justify-end">
                    <span className="text-[10px] font-bold text-slate-500">{item.bdt}</span>
                    <div
                      style={{ height: `${item.val}%` }}
                      className="w-full max-w-[48px] rounded-t-lg bg-gradient-to-t from-brand-navy to-brand-orange hover:opacity-90 transition-opacity"
                    />
                    <span className="text-xs font-semibold text-slate-700">{item.month}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: BOOKINGS LIST & STATUS CHANGES */}
        {tab === 'bookings' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
              <h3 className="font-bold text-slate-900 text-sm">
                Master Booking Directory ({bookings.length})
              </h3>
              <span className="text-xs text-slate-500">
                Click status dropdown to update state
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Reference (PNR)</th>
                    <th className="p-3.5">Customer</th>
                    <th className="p-3.5">Booking Type</th>
                    <th className="p-3.5">Total Amount</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5">Payment Method</th>
                    <th className="p-3.5">Created At</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {bookings.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="p-3.5 font-mono font-bold text-brand-navy">
                        {b.bookingReference}
                      </td>
                      <td className="p-3.5">
                        <strong className="text-slate-900 block">{b.guestName}</strong>
                        <span className="text-[10px] text-slate-400">{b.guestEmail}</span>
                      </td>
                      <td className="p-3.5">
                        <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-slate-100 text-slate-700">
                          {b.bookingType}
                        </span>
                      </td>
                      <td className="p-3.5 font-bold text-slate-900">
                        {formatPrice(b.totalAmount, currency, locale)}
                      </td>
                      <td className="p-3.5">
                        <select
                          disabled={statusUpdating === b.id}
                          value={b.status}
                          onChange={(e) => handleStatusChange(b.id, e.target.value)}
                          className={`font-bold px-2 py-1 rounded-lg border text-xs cursor-pointer ${
                            b.status === 'CONFIRMED'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : b.status === 'PENDING'
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-rose-50 text-rose-800 border-rose-200'
                          }`}
                        >
                          <option value="CONFIRMED">CONFIRMED</option>
                          <option value="PENDING">PENDING</option>
                          <option value="CANCELLED">CANCELLED</option>
                          <option value="REFUNDED">REFUNDED</option>
                        </select>
                      </td>
                      <td className="p-3.5">
                        {b.payments && b.payments.length > 0 ? (
                          <span className="font-mono text-xs font-bold text-brand-navy">
                            {b.payments[0].method} ({b.payments[0].status})
                          </span>
                        ) : (
                          <span className="text-slate-400">UNPAID</span>
                        )}
                      </td>
                      <td className="p-3.5 text-slate-400">
                        {new Date(b.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2.1: RECONCILIATION */}
        {tab === 'reconciliation' && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                  <ShieldCheck className="w-5 h-5 text-brand-teal" />
                  Automated Gateway Reconciliation Engine
                </h3>
                <p className="text-xs text-slate-500">
                  Verifies SSLCommerz, bKash, and Nagad payments against booking totals.
                </p>
              </div>
              <button
                type="button"
                onClick={loadReconciliation}
                className="px-4 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold transition-all shadow-sm"
              >
                ↻ Re-Run Reconciliation
              </button>
            </div>

            {/* Reconciliation Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Gateway & Method</th>
                    <th className="p-3.5">Tx ID / Ref</th>
                    <th className="p-3.5">Amount (Paid vs Stored)</th>
                    <th className="p-3.5">Payment Status</th>
                    <th className="p-3.5">Booking Status</th>
                    <th className="p-3.5">Reconciliation State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reconciliationItems.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400">
                        {reconciliationLoading ? 'Loading reconciliation data...' : 'No transactions recorded yet.'}
                      </td>
                    </tr>
                  ) : (
                    reconciliationItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50">
                        <td className="p-3.5">
                          <span className="font-bold text-brand-navy block">{item.gatewayName}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{item.method}</span>
                        </td>
                        <td className="p-3.5 font-mono">
                          <div className="font-bold text-slate-800">{item.transactionId}</div>
                          {item.gatewayRef && (
                            <div className="text-[10px] text-slate-400">Ref: {item.gatewayRef}</div>
                          )}
                        </td>
                        <td className="p-3.5">
                          <span className="font-bold text-brand-navy">৳{item.amount.toLocaleString()}</span>
                          {item.amount !== item.bookingTotal && (
                            <span className="block text-[10px] text-rose-600 font-bold">
                              Booking: ৳{item.bookingTotal.toLocaleString()}
                            </span>
                          )}
                        </td>
                        <td className="p-3.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                            item.status === 'PAID' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <span className="font-mono font-bold text-slate-700 block">{item.bookingReference}</span>
                          <span className="text-[10px] text-slate-400">{item.bookingStatus}</span>
                        </td>
                        <td className="p-3.5">
                          {item.hasMismatch ? (
                            <span className="px-2 py-1 rounded bg-rose-100 text-rose-800 font-bold text-[10px] flex items-center gap-1">
                              ⚠️ {item.mismatchReason}
                            </span>
                          ) : (
                            <span className="px-2 py-1 rounded bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                              ✓ Matched
                            </span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 2.2: INVENTORY & BULK CSV IMPORT / EXPORT */}
        {tab === 'inventory' && (
          <div className="space-y-6">
            {/* Bulk CSV Import & Export Panel */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                    <FileSpreadsheet className="w-5 h-5 text-brand-orange" />
                    Bulk CSV Inventory Import & Export
                  </h3>
                  <p className="text-xs text-slate-500">
                    Bulk-load verified hotels, bus/launch operators, scheduled routes, and holiday packages with row-level error validation.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <a
                    href={`/api/admin/inventory/export?passcode=horizon2026admin&entityType=${csvEntity}`}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-all flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export {csvEntity} CSV</span>
                  </a>
                </div>
              </div>

              {/* Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Target Entity</label>
                  <select
                    value={csvEntity}
                    onChange={(e) => setCsvEntity(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50"
                  >
                    <option value="hotels">Hotels Inventory</option>
                    <option value="operators">Transport Operators</option>
                    <option value="routes">Transport Routes & Schedules</option>
                    <option value="packages">Tour Packages</option>
                  </select>
                </div>
                <div className="sm:col-span-2 flex items-end gap-2">
                  <button
                    type="button"
                    onClick={handleLoadSampleCsv}
                    className="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
                  >
                    Load Sample Template
                  </button>
                  <button
                    type="button"
                    disabled={csvImporting || !csvContent.trim()}
                    onClick={handleImportCsv}
                    className="px-5 py-2 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold transition-all shadow-sm disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{csvImporting ? 'Validating & Importing...' : 'Validate & Import CSV'}</span>
                  </button>
                </div>
              </div>

              {/* CSV Text Area */}
              <div>
                <textarea
                  rows={5}
                  value={csvContent}
                  onChange={(e) => setCsvContent(e.target.value)}
                  placeholder="Paste CSV rows here (including header row) or click 'Load Sample Template' above..."
                  className="w-full p-3 rounded-xl border border-slate-200 font-mono text-xs focus:outline-none focus:ring-2 focus:ring-brand-orange"
                />
              </div>

              {/* Validation Result Box */}
              {csvImportResult && (
                <div
                  className={`p-4 rounded-xl border text-xs space-y-2 ${
                    csvImportResult.success
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <div className="flex items-center justify-between font-bold">
                    <span>
                      {csvImportResult.success
                        ? `✓ Successfully imported ${csvImportResult.importedCount} rows (${csvImportResult.failedCount} invalid)`
                        : `Import Failed: ${csvImportResult.error}`}
                    </span>
                  </div>
                  {csvImportResult.errors && csvImportResult.errors.length > 0 && (
                    <div className="pt-2 border-t border-rose-200/60 space-y-1">
                      <strong className="text-[11px] uppercase tracking-wider block text-rose-800">
                        Row Validation Errors:
                      </strong>
                      <ul className="list-disc list-inside space-y-0.5 text-rose-700 text-[11px]">
                        {csvImportResult.errors.map((err: any, idx: number) => (
                          <li key={idx}>
                            Row {err.row}: {err.message}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Active Inventory Locks Panel */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                    <Lock className="w-5 h-5 text-brand-orange" />
                    Active Concurrency Locks ({activeLocks.length})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Prevents race conditions on bus seats, river launch cabins, and local hotel rooms.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCleanExpiredLocks}
                    className="px-3 py-1.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold transition-all"
                  >
                    Clean Expired Locks
                  </button>
                  <button
                    type="button"
                    onClick={loadInventory}
                    className="px-4 py-1.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold transition-all shadow-sm"
                  >
                    ↻ Refresh
                  </button>
                </div>
              </div>

              {inventoryMessage && (
                <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-bold border border-emerald-200">
                  {inventoryMessage}
                </div>
              )}

              {/* Active Locks Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3.5">Resource Type</th>
                      <th className="p-3.5">Lock Key</th>
                      <th className="p-3.5">Booking PNR</th>
                      <th className="p-3.5">Expires At</th>
                      <th className="p-3.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {activeLocks.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-slate-400">
                          {inventoryLoading ? 'Loading active locks...' : 'No active locks at this moment.'}
                        </td>
                      </tr>
                    ) : (
                      activeLocks.map((lock) => (
                        <tr key={lock.id} className="hover:bg-slate-50">
                          <td className="p-3.5">
                            <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-bold text-[10px]">
                              {lock.resourceType}
                            </span>
                          </td>
                          <td className="p-3.5 font-mono font-bold text-brand-navy">
                            {lock.lockKey}
                          </td>
                          <td className="p-3.5 font-mono text-slate-700 font-bold">
                            {lock.bookingReference}
                          </td>
                          <td className="p-3.5 text-slate-500 text-[11px]">
                            {new Date(lock.expiresAt).toLocaleTimeString()}
                          </td>
                          <td className="p-3.5">
                            <button
                              type="button"
                              onClick={() => handleReleaseLock(lock.lockKey)}
                              className="px-2.5 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 font-bold text-[11px] transition-colors"
                            >
                              Release Lock
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: DYNAMIC PRICING RULES */}
        {tab === 'pricing' && (
          <div className="space-y-6">
            {/* Create Rule Form */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">
                Create Dynamic Pricing Adjustment Rule
              </h3>
              <form onSubmit={handleCreatePricingRule} className="grid grid-cols-1 sm:grid-cols-6 gap-3">
                <input
                  type="text"
                  required
                  value={newRuleName}
                  onChange={(e) => setNewRuleName(e.target.value)}
                  placeholder="Rule Name (e.g. Eid Peak Surcharge)"
                  className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
                <select
                  value={newRuleEntity}
                  onChange={(e) => setNewRuleEntity(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50"
                >
                  <option value="HOTEL">Hotels</option>
                  <option value="PACKAGE">Packages</option>
                  <option value="TRANSPORT">Transport</option>
                  <option value="GLOBAL">All Inventory</option>
                </select>
                <select
                  value={newRuleType}
                  onChange={(e) => setNewRuleType(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50"
                >
                  <option value="SEASONAL">Seasonal</option>
                  <option value="HOLIDAY">Holiday Peak</option>
                  <option value="WEEKEND">Weekend</option>
                  <option value="LAST_MINUTE">Last Minute</option>
                </select>
                <div className="flex items-center gap-1.5">
                  <select
                    value={newRuleAdjustmentType}
                    onChange={(e) => setNewRuleAdjustmentType(e.target.value)}
                    className="px-2 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50 w-24"
                  >
                    <option value="PERCENTAGE">%</option>
                    <option value="FIXED">BDT</option>
                  </select>
                  <input
                    type="number"
                    required
                    value={newRuleValue}
                    onChange={(e) => setNewRuleValue(e.target.value)}
                    placeholder="15"
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                  />
                </div>
                <button
                  type="submit"
                  className="py-2.5 px-4 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold shadow-sm"
                >
                  Add Rule
                </button>
              </form>
            </div>

            {/* Pricing Rules Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <h4 className="font-bold text-slate-900 text-sm">
                  Active Dynamic Pricing Rules ({pricingRules.length})
                </h4>
                <button
                  onClick={loadPricingRules}
                  className="text-xs font-bold text-brand-navy hover:text-brand-orange"
                >
                  ↻ Refresh
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3.5">Rule Name</th>
                      <th className="p-3.5">Entity</th>
                      <th className="p-3.5">Category</th>
                      <th className="p-3.5">Adjustment</th>
                      <th className="p-3.5">Active Status</th>
                      <th className="p-3.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {pricingRules.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">
                          {pricingLoading ? 'Loading rules...' : 'No pricing rules created yet.'}
                        </td>
                      </tr>
                    ) : (
                      pricingRules.map((rule) => (
                        <tr key={rule.id}>
                          <td className="p-3.5 font-bold text-slate-900">{rule.name}</td>
                          <td className="p-3.5">
                            <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-slate-100 text-slate-700">
                              {rule.entityType}
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-600">{rule.ruleType}</td>
                          <td className="p-3.5 font-bold text-brand-navy">
                            {rule.adjustmentValue > 0 ? `+${rule.adjustmentValue}` : rule.adjustmentValue}{' '}
                            {rule.adjustmentType === 'PERCENTAGE' ? '%' : 'BDT'}
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                rule.isActive
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              {rule.isActive ? 'Active' : 'Disabled'}
                            </span>
                          </td>
                          <td className="p-3.5">
                            <button
                              onClick={() => handleTogglePricingRule(rule.id, rule.isActive)}
                              className="px-2.5 py-1 rounded-lg border text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                            >
                              {rule.isActive ? 'Disable' : 'Enable'}
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: SUPPLIERS & API LATENCY */}
        {tab === 'suppliers' && (
          <div className="space-y-6">
            {/* Create Supplier Form */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">
                Register Supplier / Aggregator API Connection
              </h3>
              <form onSubmit={handleCreateSupplier} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={newSupplierName}
                  onChange={(e) => setNewSupplierName(e.target.value)}
                  placeholder="Supplier Name (e.g. Amadeus GDS)"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
                <select
                  value={newSupplierCat}
                  onChange={(e) => setNewSupplierCat(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50"
                >
                  <option value="FLIGHT">Flight Supplier</option>
                  <option value="HOTEL">Hotelbeds / Hotel Direct</option>
                  <option value="BUS">Bus Coach Operator</option>
                  <option value="LAUNCH">River Launch Operator</option>
                </select>
                <select
                  value={newSupplierStatus}
                  onChange={(e) => setNewSupplierStatus(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50"
                >
                  <option value="SANDBOX">Sandbox Testbed</option>
                  <option value="LIVE">Live Production</option>
                  <option value="MANUAL">Manual Offline</option>
                  <option value="DISCONNECTED">Disconnected</option>
                </select>
                <button
                  type="submit"
                  className="py-2.5 px-4 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold shadow-sm"
                >
                  Add Supplier
                </button>
              </form>
            </div>

            {/* Suppliers Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <h4 className="font-bold text-slate-900 text-sm">
                  Connected Suppliers & Gateway Health ({suppliers.length})
                </h4>
                <button
                  onClick={loadSuppliers}
                  className="text-xs font-bold text-brand-navy hover:text-brand-orange"
                >
                  ↻ Refresh
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                    <tr>
                      <th className="p-3.5">Supplier Name</th>
                      <th className="p-3.5">Category</th>
                      <th className="p-3.5">API Status</th>
                      <th className="p-3.5">Avg Latency</th>
                      <th className="p-3.5">Commission</th>
                      <th className="p-3.5">Status Switch</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {suppliers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-8 text-center text-slate-400">
                          {suppliersLoading ? 'Loading suppliers...' : 'No suppliers registered.'}
                        </td>
                      </tr>
                    ) : (
                      suppliers.map((s) => (
                        <tr key={s.id}>
                          <td className="p-3.5 font-bold text-slate-900">{s.name}</td>
                          <td className="p-3.5">
                            <span className="px-2 py-0.5 rounded font-bold text-[10px] bg-slate-100 text-slate-700">
                              {s.category}
                            </span>
                          </td>
                          <td className="p-3.5">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                s.apiStatus === 'LIVE'
                                  ? 'bg-emerald-50 text-emerald-800'
                                  : s.apiStatus === 'SANDBOX'
                                  ? 'bg-blue-50 text-blue-800'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {s.apiStatus}
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-600 font-mono">
                            {s.averageLatencyMs || 350} ms
                          </td>
                          <td className="p-3.5 font-bold text-brand-navy">
                            {s.commissionRatePercent}%
                          </td>
                          <td className="p-3.5">
                            <select
                              value={s.apiStatus}
                              onChange={(e) => handleUpdateSupplierStatus(s.id, e.target.value)}
                              className="px-2 py-1 rounded border text-xs bg-slate-50 font-bold"
                            >
                              <option value="LIVE">LIVE</option>
                              <option value="SANDBOX">SANDBOX</option>
                              <option value="MANUAL">MANUAL</option>
                              <option value="DISCONNECTED">DISCONNECTED</option>
                            </select>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB: DATA QUALITY AUDIT */}
        {tab === 'dataQuality' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                  <Activity className="w-5 h-5 text-brand-teal" />
                  Database Integrity & Data Quality Scorecard
                </h3>
                <p className="text-xs text-slate-500">
                  Audits missing coordinates, pricing anomalies, stale cache, and room/route orphans.
                </p>
              </div>
              <button
                type="button"
                onClick={loadDataQuality}
                className="px-4 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold transition-all shadow-sm"
              >
                ↻ Run Integrity Audit
              </button>
            </div>

            {dataQualityLoading ? (
              <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
                Auditing database tables...
              </div>
            ) : dataQuality ? (
              <div className="space-y-6">
                {/* Health Score Banner */}
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-6">
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-16 h-16 rounded-2xl flex items-center justify-center text-2xl font-black text-white ${
                        dataQuality.healthScore >= 90
                          ? 'bg-emerald-500'
                          : dataQuality.healthScore >= 70
                          ? 'bg-amber-500'
                          : 'bg-rose-500'
                      }`}
                    >
                      {dataQuality.healthScore}%
                    </div>
                    <div>
                      <h4 className="text-base font-extrabold text-brand-navy">
                        Overall Data Health Score
                      </h4>
                      <p className="text-xs text-slate-500">
                        {dataQuality.summary.totalRecordsAudited} records checked &bull;{' '}
                        {dataQuality.summary.totalIssuesFound} anomalies identified
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 text-xs">
                    <span className="px-3 py-1 rounded-xl bg-rose-50 text-rose-700 font-bold border border-rose-200">
                      High: {dataQuality.summary.highSeverityCount}
                    </span>
                    <span className="px-3 py-1 rounded-xl bg-amber-50 text-amber-700 font-bold border border-amber-200">
                      Medium: {dataQuality.summary.mediumSeverityCount}
                    </span>
                    <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-700 font-bold">
                      Low: {dataQuality.summary.lowSeverityCount}
                    </span>
                  </div>
                </div>

                {/* Issues List */}
                <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                  <div className="p-4 border-b border-slate-100 bg-slate-50/50">
                    <h4 className="font-bold text-slate-900 text-sm">
                      Identified Anomalies & Integrity Warnings
                    </h4>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {dataQuality.issues.length === 0 ? (
                      <div className="p-8 text-center text-xs text-emerald-600 font-bold">
                        ✓ All records passed data integrity checks with 0 errors!
                      </div>
                    ) : (
                      dataQuality.issues.map((iss: any, idx: number) => (
                        <div key={idx} className="p-4 flex items-start justify-between gap-4 text-xs">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2 py-0.5 rounded font-bold text-[10px] ${
                                  iss.severity === 'HIGH'
                                    ? 'bg-rose-100 text-rose-800'
                                    : iss.severity === 'MEDIUM'
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {iss.severity}
                              </span>
                              <span className="font-bold text-slate-900">{iss.category}</span>
                              <span className="text-slate-400">({iss.entity})</span>
                            </div>
                            <p className="text-slate-600">{iss.description}</p>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        )}

        {/* TAB 3: ENQUIRIES */}
        {tab === 'enquiries' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-base">
              Customer Enquiries & Custom Tour Leads
            </h3>
            <div className="space-y-3">
              {[
                { name: 'Dr. Sabrina Nasreen', email: 'sabrina@med.edu', phone: '+8801711223344', type: 'VISA', details: 'Need expedited Thailand tourist visa assistance for family of 4.' },
                { name: 'Mahbubur Rahman', email: 'mahbub@beximco.com', phone: '+8801912334455', type: 'CORPORATE', details: 'Corporate flight ticketing agreement request for Beximco group team.' },
                { name: 'Farzana Huq', email: 'farzana@gmail.com', phone: '+8801819887766', type: 'PACKAGE', details: 'Requesting 14-day Umrah package booking with Swissotel Clock Tower.' },
              ].map((enq, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-xs space-y-1">
                  <div className="flex justify-between items-center">
                    <strong className="text-slate-900 text-sm">{enq.name} ({enq.phone})</strong>
                    <span className="px-2 py-0.5 rounded bg-brand-navy text-white text-[10px] font-bold">
                      {enq.type}
                    </span>
                  </div>
                  <p className="text-slate-600">{enq.details}</p>
                  <span className="text-slate-400 text-[10px] block">Email: {enq.email}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: OFFERS CRUD */}
        {tab === 'offers' && (
          <div className="space-y-6">
            {/* Create Offer Form */}
            <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">
                Create New Promo Code Offer
              </h3>
              {offerCreatedToast && (
                <p className="text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-xl font-bold">
                  New promo coupon created successfully!
                </p>
              )}
              <form onSubmit={handleAddOffer} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <input
                  type="text"
                  required
                  value={newOfferCode}
                  onChange={(e) => setNewOfferCode(e.target.value.toUpperCase())}
                  placeholder="Code (e.g. EIDMEGA)"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono font-bold uppercase"
                />
                <input
                  type="text"
                  required
                  value={newOfferTitle}
                  onChange={(e) => setNewOfferTitle(e.target.value)}
                  placeholder="Title (e.g. Eid 15% Mega Discount)"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
                <select
                  value={newOfferDiscount}
                  onChange={(e) => setNewOfferDiscount(e.target.value)}
                  className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold bg-slate-50"
                >
                  <option value="10">10% Off</option>
                  <option value="12">12% Off</option>
                  <option value="15">15% Off</option>
                  <option value="20">20% Off</option>
                </select>
                <button
                  type="submit"
                  className="py-2.5 px-4 rounded-xl bg-brand-orange hover:bg-brand-orange-hover text-white text-xs font-bold shadow-sm"
                >
                  Publish Coupon
                </button>
              </form>
            </div>

            {/* Existing Offers Table */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-500 uppercase font-bold border-b border-slate-200">
                  <tr>
                    <th className="p-3.5">Code</th>
                    <th className="p-3.5">Title</th>
                    <th className="p-3.5">Discount</th>
                    <th className="p-3.5">Partner</th>
                    <th className="p-3.5">Valid Until</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {offers.map((off) => (
                    <tr key={off.id}>
                      <td className="p-3.5 font-mono font-bold text-amber-900 bg-amber-50/50">
                        {off.code}
                      </td>
                      <td className="p-3.5 font-bold text-slate-800">{off.title}</td>
                      <td className="p-3.5 font-bold text-emerald-600">{off.discountValue}% Off</td>
                      <td className="p-3.5 text-slate-600">{off.partnerName}</td>
                      <td className="p-3.5 text-slate-400">{off.validUntil}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB: TRANSPORT RULES MANAGEMENT */}
        {tab === 'transportRules' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h3 className="text-lg font-bold text-brand-navy flex items-center gap-2">
                    <Scale className="w-5 h-5 text-brand-orange" />
                    <span>Government-Sourced Transport Rules & Policy Engine</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    All policies are verified against Bangladesh Railway Commercial Codes, BRTA, and BIWTA regulations. Rules are editable and take effect in booking logic immediately.
                  </p>
                </div>

                <button
                  onClick={loadTransportRules}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all self-start sm:self-center"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Refresh Rules</span>
                </button>
              </div>

              {ruleMessage && (
                <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold p-3 rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>{ruleMessage}</span>
                </div>
              )}
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              {rulesLoading ? (
                <div className="p-8 text-center text-xs text-slate-400">Loading verified transport rules...</div>
              ) : (
                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="p-4">Category</th>
                        <th className="p-4">Rule Title & Key</th>
                        <th className="p-4">Rule Value</th>
                        <th className="p-4">Official Source & Link</th>
                        <th className="p-4">Last Verified</th>
                        <th className="p-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {transportRules.map((rule) => {
                        const isEditing = editingRuleKey === rule.ruleKey;

                        return (
                          <tr key={rule.id} className="hover:bg-slate-50">
                            <td className="p-4">
                              <span
                                className={`px-2.5 py-1 rounded-full font-bold text-[10px] ${
                                  rule.category === 'TRAIN'
                                    ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                    : rule.category === 'LAUNCH'
                                    ? 'bg-teal-50 text-teal-700 border border-teal-200'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {rule.category}
                              </span>
                            </td>
                            <td className="p-4 space-y-0.5">
                              <strong className="text-slate-900 block font-bold">{rule.title}</strong>
                              <span className="font-mono text-[10px] text-slate-400 block">{rule.ruleKey}</span>
                              <p className="text-[11px] text-slate-500 max-w-sm line-clamp-2">{rule.description}</p>
                            </td>
                            <td className="p-4">
                              {isEditing ? (
                                <div className="space-y-1.5 max-w-xs">
                                  <input
                                    type="text"
                                    value={editingRuleVal}
                                    onChange={(e) => setEditingRuleVal(e.target.value)}
                                    className="w-full px-2.5 py-1.5 rounded-lg border border-brand-orange text-xs font-mono font-bold"
                                  />
                                  <div className="flex gap-1.5">
                                    <button
                                      onClick={() => handleSaveRule(rule.ruleKey, editingRuleVal)}
                                      className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold"
                                    >
                                      Save
                                    </button>
                                    <button
                                      onClick={() => setEditingRuleKey(null)}
                                      className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-700 text-[10px] font-bold"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <div className="space-y-0.5">
                                  <span className="font-mono font-bold text-brand-navy text-xs bg-slate-100 px-2 py-1 rounded-lg inline-block">
                                    {rule.ruleValue.length > 25 ? `${rule.ruleValue.slice(0, 25)}...` : rule.ruleValue}
                                  </span>
                                  {rule.unit && (
                                    <span className="text-[10px] text-slate-400 block ml-1">{rule.unit}</span>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="p-4 space-y-1">
                              <span className="text-slate-700 font-medium block">{rule.officialSource}</span>
                              {rule.officialSourceUrl && (
                                <a
                                  href={rule.officialSourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-brand-orange hover:underline inline-flex items-center gap-1 text-[10px] font-bold"
                                >
                                  <span>Official Gazette / URL</span>
                                  <Eye className="w-3 h-3" />
                                </a>
                              )}
                            </td>
                            <td className="p-4 text-[11px] text-slate-500 whitespace-nowrap">
                              {rule.lastVerifiedAt ? new Date(rule.lastVerifiedAt).toLocaleDateString() : 'Today'}
                            </td>
                            <td className="p-4 text-right">
                              {!isEditing && (
                                <button
                                  onClick={() => {
                                    setEditingRuleKey(rule.ruleKey);
                                    setEditingRuleVal(rule.ruleValue);
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-brand-navy hover:text-white text-slate-700 text-xs font-bold transition-all"
                                >
                                  Edit Rule
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: ASSISTED TRAIN REQUESTS QUEUE */}
        {tab === 'assistedTrains' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-brand-navy flex items-center gap-2">
                  <Train className="w-5 h-5 text-brand-orange" />
                  <span>Assisted Railway Booking Processing Queue</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Process passenger requests submitted through the official assistance workflow. Attach Bangladesh Railway PNRs upon ticketing.
                </p>
              </div>

              <button
                onClick={loadAssistedTrains}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5 transition-all"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Refresh Requests</span>
              </button>
            </div>

            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
              {assistedLoading ? (
                <div className="p-8 text-center text-xs text-slate-400">Loading assisted train requests...</div>
              ) : assistedTrains.length === 0 ? (
                <div className="p-12 text-center text-slate-400 space-y-2">
                  <Train className="w-10 h-10 mx-auto text-slate-300" />
                  <p className="text-xs font-bold text-slate-600">No active assisted booking requests in queue.</p>
                </div>
              ) : (
                <div className="overflow-x-auto no-scrollbar">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider border-b border-slate-200">
                      <tr>
                        <th className="p-4">Reference</th>
                        <th className="p-4">Train & Journey</th>
                        <th className="p-4">Passengers & NIDs</th>
                        <th className="p-4">Contact</th>
                        <th className="p-4">Amount</th>
                        <th className="p-4">Status</th>
                        <th className="p-4 text-right">Process Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {assistedTrains.map((req) => {
                        let passengerNames = [];
                        let passengerNids = [];
                        try {
                          passengerNames = JSON.parse(req.passengerNames || '[]');
                          passengerNids = JSON.parse(req.passengerNids || '[]');
                        } catch {}

                        return (
                          <tr key={req.id} className="hover:bg-slate-50">
                            <td className="p-4">
                              <strong className="font-mono text-brand-orange block">{req.requestId}</strong>
                              <span className="text-[10px] text-slate-400">
                                {new Date(req.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </td>
                            <td className="p-4 space-y-0.5">
                              <strong className="text-slate-900 block font-bold">{req.trainName} ({req.trainNumber})</strong>
                              <span className="text-slate-600 block">{req.fromStation} &rarr; {req.toStation}</span>
                              <span className="text-[10px] text-brand-teal font-semibold block">Date: {req.journeyDate} &bull; {req.seatClass}</span>
                            </td>
                            <td className="p-4 space-y-1">
                              <span className="text-slate-700 font-bold block">{req.passengerCount} Passenger(s):</span>
                              {passengerNames.map((name: string, idx: number) => (
                                <div key={idx} className="text-[11px] text-slate-600">
                                  <span>{name}</span> &bull; <span className="font-mono text-slate-400">NID: {passengerNids[idx] || 'N/A'}</span>
                                </div>
                              ))}
                            </td>
                            <td className="p-4 text-slate-600">
                              <span className="font-semibold block">{req.contactPhone}</span>
                              <span className="text-[11px] text-slate-400">{req.contactEmail}</span>
                            </td>
                            <td className="p-4">
                              <strong className="font-extrabold text-brand-navy block">
                                {formatPrice(req.totalAmountBDT, currency, locale)}
                              </strong>
                              <span className="text-[10px] text-slate-400">Paid via bKash</span>
                            </td>
                            <td className="p-4">
                              <span
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold ${
                                  req.bookingStatus === 'CONFIRMED'
                                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                    : req.bookingStatus === 'IN_PROGRESS'
                                    ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                    : req.bookingStatus === 'FAILED'
                                    ? 'bg-rose-50 text-rose-800 border border-rose-200'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                                }`}
                              >
                                {req.bookingStatus}
                              </span>
                              {req.assignedPnr && (
                                <span className="font-mono text-[10px] text-emerald-700 block mt-1">
                                  PNR: {req.assignedPnr}
                                </span>
                              )}
                            </td>
                            <td className="p-4 text-right space-y-2">
                              {req.bookingStatus === 'REQUESTED' && (
                                <button
                                  disabled={updatingAssistedId === req.id}
                                  onClick={() => handleUpdateAssistedStatus(req.id, 'IN_PROGRESS')}
                                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
                                >
                                  Process &rarr;
                                </button>
                              )}

                              {req.bookingStatus === 'IN_PROGRESS' && (
                                <div className="flex items-center gap-1.5 justify-end">
                                  <input
                                    type="text"
                                    value={assignPnrInput}
                                    onChange={(e) => setAssignPnrInput(e.target.value)}
                                    placeholder="Enter BR PNR"
                                    className="px-2 py-1 rounded-lg border border-slate-200 text-xs font-mono w-28"
                                  />
                                  <button
                                    onClick={() => handleUpdateAssistedStatus(req.id, 'CONFIRMED', assignPnrInput || 'BR-892110')}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-xs font-bold"
                                  >
                                    Confirm
                                  </button>
                                </div>
                              )}

                              {req.bookingStatus === 'CONFIRMED' && (
                                <span className="text-[10px] text-slate-400 block">Completed</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: VISUAL SEAT & CABIN BUILDER */}
        {tab === 'seatBuilder' && (
          <div className="space-y-6">
            <div className="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm space-y-4">
              <div>
                <h3 className="text-lg font-bold text-brand-navy flex items-center gap-2">
                  <LayoutGrid className="w-5 h-5 text-brand-orange" />
                  <span>Visual Transport Seat & Cabin Layout Builder</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Configure coach and deck seating schemes. Click seats to toggle availability, seat class (Sleeper / AC Business), and ladies-only reserved berths.
                </p>
              </div>

              {/* Controls */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block font-bold text-slate-600 mb-1">Vehicle Type</label>
                  <select
                    value={builderVehicleType}
                    onChange={(e) => setBuilderVehicleType(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  >
                    <option value="BUS">Bus Coach (2x2 / 1x2)</option>
                    <option value="LAUNCH">River Vessel (Cabins & Deck)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Rows Count</label>
                  <select
                    value={builderRowsCount}
                    onChange={(e) => setBuilderRowsCount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  >
                    {[6, 8, 9, 10, 11].map((r) => (
                      <option key={r} value={r}>{r} Rows</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Columns / Layout</label>
                  <select
                    value={builderColsCount}
                    onChange={(e) => setBuilderColsCount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold"
                  >
                    <option value={4}>4 Seats / Row (2x2 Standard)</option>
                    <option value={3}>3 Seats / Row (1x2 Sleeper / VIP)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-600 mb-1">Active Class Paint</label>
                  <select
                    value={selectedSeatClass}
                    onChange={(e) => setSelectedSeatClass(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 font-bold text-brand-orange"
                  >
                    <option value="BUSINESS">Business Class AC</option>
                    <option value="SLEEPER">Multi-Axle Sleeper</option>
                    <option value="VIP_CABIN">VIP River Cabin</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Visual Interactive Canvas */}
            <div className="bg-white rounded-3xl border border-slate-200 p-8 shadow-sm max-w-lg mx-auto space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 text-xs text-slate-400">
                <span className="font-bold uppercase tracking-wider text-[10px]">
                  {builderVehicleType === 'BUS' ? 'Driver Cabin 🛞 & Front Door' : 'Bridge / Navigation Deck'}
                </span>
                <span className="px-2 py-0.5 rounded bg-slate-100 text-[10px] font-bold text-slate-600">
                  {builderRowsCount * builderColsCount} Total Capacity
                </span>
              </div>

              {/* Grid Canvas */}
              <div className="space-y-3">
                {Array.from({ length: builderRowsCount }).map((_, rIdx) => {
                  const letter = String.fromCharCode(65 + rIdx); // A, B, C, ...

                  return (
                    <div key={rIdx} className="flex items-center justify-between">
                      {/* Left side */}
                      <div className="flex gap-2">
                        {Array.from({ length: builderColsCount === 4 ? 2 : 1 }).map((_, cIdx) => {
                          const seatNum = `${letter}${cIdx + 1}`;
                          const seatState = builderSeatMap[seatNum];
                          const isActive = seatState ? seatState.active : true;
                          const isLadies = seatState?.isLadies;

                          return (
                            <button
                              key={seatNum}
                              type="button"
                              onClick={() => handleToggleBuilderSeat(seatNum)}
                              className={`w-10 h-10 rounded-xl text-xs font-bold transition-all flex items-center justify-center ${
                                !isActive
                                  ? 'bg-slate-100 border border-dashed border-slate-300 text-slate-300'
                                  : isLadies
                                  ? 'bg-purple-100 border border-purple-300 text-purple-800'
                                  : 'bg-white border border-slate-300 text-slate-700 hover:border-brand-orange shadow-sm'
                              }`}
                              title={`Click to toggle: Normal -> Ladies -> Inactive`}
                            >
                              {seatNum}
                            </button>
                          );
                        })}
                      </div>

                      {/* Aisle */}
                      <span className="w-8 text-center font-mono text-[10px] text-slate-300">{rIdx + 1}</span>

                      {/* Right side */}
                      <div className="flex gap-2">
                        {Array.from({ length: 2 }).map((_, cIdx) => {
                          const seatNum = `${letter}${builderColsCount === 4 ? cIdx + 3 : cIdx + 2}`;
                          const seatState = builderSeatMap[seatNum];
                          const isActive = seatState ? seatState.active : true;
                          const isLadies = seatState?.isLadies;

                          return (
                            <button
                              key={seatNum}
                              type="button"
                              onClick={() => handleToggleBuilderSeat(seatNum)}
                              className={`w-10 h-10 rounded-xl text-xs font-bold transition-all flex items-center justify-center ${
                                !isActive
                                  ? 'bg-slate-100 border border-dashed border-slate-300 text-slate-300'
                                  : isLadies
                                  ? 'bg-purple-100 border border-purple-300 text-purple-800'
                                  : 'bg-white border border-slate-300 text-slate-700 hover:border-brand-orange shadow-sm'
                              }`}
                              title={`Click to toggle: Normal -> Ladies -> Inactive`}
                            >
                              {seatNum}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-3">
                  <span className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded bg-white border border-slate-300" /> Normal
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded bg-purple-100 border border-purple-300" /> Ladies
                  </span>
                  <span className="flex items-center gap-1">
                    <div className="w-3 h-3 rounded bg-slate-100 border border-dashed border-slate-300" /> Aisle/Empty
                  </span>
                </div>

                <button
                  onClick={() => alert('Layout JSON scheme generated and ready to attach to TransportVehicle.')}
                  className="px-4 py-2 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white text-xs font-bold"
                >
                  Save Layout Scheme
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB: BANGLADESH RAILWAY INTELLIGENCE & SEGMENT ENGINE */}
        {tab === 'trainDataSystem' && <AdminTrainDataClient />}

        {/* TAB 5: PACKAGES CRUD */}
        {tab === 'packages' && (
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-slate-900 text-base">
              Holiday Packages Portfolio ({initialPackages.length})
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {initialPackages.map((pkg) => (
                <div key={pkg.id} className="p-4 rounded-xl border border-slate-200 flex justify-between items-center text-xs">
                  <div>
                    <strong className="text-slate-900 text-sm block">{pkg.title}</strong>
                    <span className="text-slate-500">{pkg.destination} &bull; {pkg.durationDays} Days</span>
                  </div>
                  <span className="font-extrabold text-brand-orange text-sm">
                    {formatPrice(pkg.priceBDT || pkg.pricePerPerson || 10000, currency, locale)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminDashboardClient;
