'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  MessageSquare,
  Send,
  Phone,
  Mail,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  User,
  Shield,
  FileText,
  Paperclip,
  Tag,
  RefreshCw,
  ExternalLink,
  ChevronRight,
  Eye,
  CornerDownRight,
  Ticket,
} from 'lucide-react';

interface Conversation {
  id: string;
  customerId?: string | null;
  channel: string;
  status: string;
  subject: string | null;
  bookingId: string | null;
  assignedStaffId: string | null;
  assignedStaffName: string | null;
  lastMessageAt: string;
  lastMessageSnippet: string | null;
  unreadCountAgent: number;
  customer?: {
    id: string;
    name: string;
    primaryPhone: string | null;
    primaryEmail: string | null;
    isVip: boolean;
    language: string;
    preferredChannel: string;
  };
  supportTickets?: Array<{
    id: string;
    ticketNumber: string;
    status: string;
    priority: string;
    category: string;
  }>;
}

interface Message {
  id: string;
  senderType: string;
  senderName: string | null;
  channel: string;
  direction: string;
  content: string;
  isInternalNote: boolean;
  deliveryStatus: string;
  createdAt: string;
}

interface CustomerSummary {
  id: string;
  name: string;
  maskedPhone: string;
  maskedEmail: string;
  maskedNid: string;
  maskedPassport: string;
  isVip: boolean;
  preferredChannel: string;
  language: string;
  totalBookingsCount: number;
  lifetimeValueBDT: number;
  consentMarketing: boolean;
  tags?: Array<{ id: string; name: string; color: string }>;
}

export default function OmnichannelInboxClient() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [activeConv, setActiveConv] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [customer, setCustomer] = useState<CustomerSummary | null>(null);
  const [recentBookings, setRecentBookings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [channelFilter, setChannelFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Composer
  const [replyText, setReplyText] = useState('');
  const [isInternalNote, setIsInternalNote] = useState(false);

  // Templates
  const [templates, setTemplates] = useState<any[]>([]);
  const [showTemplateMenu, setShowTemplateMenu] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load conversations
  const fetchConversations = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (statusFilter !== 'ALL') params.set('status', statusFilter);
      if (channelFilter !== 'ALL') params.set('channel', channelFilter);
      if (searchQuery.trim()) params.set('search', searchQuery.trim());

      const res = await fetch(`/api/crm/inbox/conversations?${params.toString()}`);
      const data = await res.json();
      if (data.success) {
        setConversations(data.conversations);
        if (data.conversations.length > 0 && !selectedId) {
          setSelectedId(data.conversations[0].id);
        }
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchConversations();
  }, [statusFilter, channelFilter]);

  // Load templates once
  useEffect(() => {
    fetch('/api/crm/templates')
      .then((r) => r.json())
      .then((data) => {
        if (data.success) setTemplates(data.templates);
      })
      .catch(console.error);
  }, []);

  // Load selected conversation
  useEffect(() => {
    if (!selectedId) return;
    setLoadingMessages(true);
    fetch(`/api/crm/inbox/conversations/${selectedId}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.success) {
          setActiveConv(data.conversation);
          setMessages(data.conversation.messages || []);
          setCustomer(data.customer);
          setRecentBookings(data.recentBookings || []);
        }
      })
      .catch(console.error)
      .finally(() => {
        setLoadingMessages(false);
      });
  }, [selectedId]);

  // Scroll to bottom when messages update
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Send message or note
  const handleSendMessage = async () => {
    if (!replyText.trim() || !selectedId) return;
    setSending(true);
    try {
      const res = await fetch(`/api/crm/inbox/conversations/${selectedId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: replyText.trim(),
          isInternalNote,
          senderName: 'Horizon Desk Agent',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setMessages((prev) => [...prev, data.message]);
        setReplyText('');
        // Refresh conversations snippet
        fetchConversations();
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSending(false);
    }
  };

  // Insert template
  const handleApplyTemplate = (tmpl: any, lang: 'en' | 'bn') => {
    const text = lang === 'bn' ? tmpl.bodyBn : tmpl.bodyEn;
    const customerName = customer?.name || 'Traveler';
    const bookingRef = activeConv?.bookingId || 'HV-PENDING';
    const replaced = text
      .replace(/{{\s*customer_name\s*}}/g, customerName)
      .replace(/{{\s*booking_ref\s*}}/g, bookingRef)
      .replace(/{{\s*service_title\s*}}/g, 'Travel Booking');
    setReplyText((prev) => (prev ? `${prev}\n${replaced}` : replaced));
    setShowTemplateMenu(false);
  };

  const getChannelBadge = (ch: string) => {
    switch (ch) {
      case 'WHATSAPP':
        return <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">WhatsApp</span>;
      case 'WEB_CHAT':
        return <span className="bg-sky-100 text-sky-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Web Chat</span>;
      case 'EMAIL':
        return <span className="bg-purple-100 text-purple-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Email</span>;
      case 'SMS':
        return <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full">SMS</span>;
      case 'PHONE_CALL':
        return <span className="bg-indigo-100 text-indigo-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Phone</span>;
      default:
        return <span className="bg-slate-100 text-slate-800 text-[10px] font-bold px-2 py-0.5 rounded-full">{ch}</span>;
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-navy text-white px-6 py-4 flex items-center justify-between shadow-md">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-white/10 rounded-lg">
            <MessageSquare className="w-5 h-5 text-orange" />
          </div>
          <div>
            <h1 className="text-lg font-bold">Horizon Voyages Omnichannel Support Inbox</h1>
            <p className="text-xs text-slate-300">Live Web Chat • WhatsApp Business • SMS • Email • Phone Calls</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/admin/support/tickets"
            className="text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-md flex items-center gap-1.5 font-medium transition"
          >
            <Ticket className="w-4 h-4" /> Support Tickets
          </Link>
          <Link
            href="/admin/crm/pipeline"
            className="text-xs bg-white/10 hover:bg-white/20 text-white px-3 py-1.5 rounded-md flex items-center gap-1.5 font-medium transition"
          >
            Sales Pipeline
          </Link>
          <Link
            href="/admin"
            className="text-xs bg-orange hover:bg-orange-dark text-navy font-bold px-3 py-1.5 rounded-md transition"
          >
            Admin Panel
          </Link>
        </div>
      </header>

      {/* Main Container */}
      <div className="flex-1 flex overflow-hidden h-[calc(100vh-68px)]">
        {/* Left Column: Thread List */}
        <div className="w-full md:w-80 lg:w-96 border-r border-slate-200 bg-white flex flex-col">
          {/* Search & Filter Bar */}
          <div className="p-3 border-b border-slate-100 space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && fetchConversations()}
                placeholder="Search name, phone, subject..."
                className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-200 rounded-md focus:outline-none focus:ring-1 focus:ring-teal"
              />
            </div>
            <div className="flex items-center justify-between text-xs gap-1">
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setStatusFilter('ACTIVE')}
                  className={`px-2 py-1 rounded font-medium ${statusFilter === 'ACTIVE' ? 'bg-navy text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  Active
                </button>
                <button
                  onClick={() => setStatusFilter('RESOLVED')}
                  className={`px-2 py-1 rounded font-medium ${statusFilter === 'RESOLVED' ? 'bg-navy text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  Resolved
                </button>
                <button
                  onClick={() => setStatusFilter('ALL')}
                  className={`px-2 py-1 rounded font-medium ${statusFilter === 'ALL' ? 'bg-navy text-white' : 'text-slate-600 hover:bg-slate-100'}`}
                >
                  All
                </button>
              </div>
              <button
                onClick={fetchConversations}
                title="Refresh"
                className="p-1 text-slate-400 hover:text-slate-600 rounded"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Conversation List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {loading ? (
              <div className="p-6 text-center text-xs text-slate-400">Loading inbox...</div>
            ) : conversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">No conversations matching filter.</div>
            ) : (
              conversations.map((c) => {
                const isSelected = c.id === selectedId;
                return (
                  <button
                    key={c.id}
                    onClick={() => setSelectedId(c.id)}
                    className={`w-full text-left p-3 transition flex flex-col gap-1.5 ${
                      isSelected ? 'bg-teal-50/60 border-l-4 border-teal' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-xs text-slate-900 truncate">
                        {c.customer?.name || 'Guest Traveler'}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(c.lastMessageAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      {getChannelBadge(c.channel)}
                      {c.customer?.isVip && (
                        <span className="bg-rose-100 text-rose-800 text-[10px] font-bold px-1.5 rounded">VIP</span>
                      )}
                      {c.unreadCountAgent > 0 && (
                        <span className="ml-auto bg-orange text-navy text-[10px] font-extrabold px-1.5 py-0.5 rounded-full">
                          {c.unreadCountAgent}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 line-clamp-1">
                      {c.lastMessageSnippet || 'No messages yet'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Center Column: Transcript & Composer */}
        <div className="flex-1 flex flex-col bg-white border-r border-slate-200">
          {/* Active Thread Bar */}
          {activeConv ? (
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between bg-white">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold text-slate-800">
                    {customer?.name || activeConv.customer?.name || 'Customer'}
                  </h2>
                  {getChannelBadge(activeConv.channel)}
                  <span className="text-xs text-slate-400">• Ref: {activeConv.id.slice(0, 8)}</span>
                </div>
                <p className="text-xs text-slate-500 truncate mt-0.5">{activeConv.subject || 'Customer Support Request'}</p>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/admin/support/tickets?newForCustomer=${activeConv.customerId || ''}&convId=${activeConv.id}`}
                  className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-1.5 rounded font-medium flex items-center gap-1 transition"
                >
                  <Ticket className="w-3.5 h-3.5" /> Create Ticket
                </Link>
              </div>
            </div>
          ) : (
            <div className="p-4 border-b border-slate-200 text-xs text-slate-400">Select a conversation</div>
          )}

          {/* Messages Scroll Area */}
          <div className="flex-1 overflow-y-auto p-5 space-y-3 bg-slate-50/50">
            {loadingMessages ? (
              <div className="text-center py-10 text-xs text-slate-400">Loading messages...</div>
            ) : messages.length === 0 ? (
              <div className="text-center py-10 text-xs text-slate-400">No messages in this conversation.</div>
            ) : (
              messages.map((m) => {
                const isAgent = m.senderType === 'AGENT' || m.senderType === 'SYSTEM';
                const isInternal = m.isInternalNote;

                if (isInternal) {
                  return (
                    <div key={m.id} className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 space-y-1 max-w-xl mx-auto shadow-sm">
                      <div className="flex items-center justify-between font-bold text-[10px] text-amber-700">
                        <span>🔒 Internal Team Note • {m.senderName || 'Staff'}</span>
                        <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    </div>
                  );
                }

                return (
                  <div
                    key={m.id}
                    className={`flex flex-col ${isAgent ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-md p-3 rounded-xl text-xs space-y-1 shadow-sm ${
                        isAgent
                          ? 'bg-navy text-white rounded-br-none'
                          : 'bg-white text-slate-800 border border-slate-200 rounded-bl-none'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3 text-[10px] opacity-75">
                        <span className="font-semibold">{m.senderName || (isAgent ? 'Support Agent' : 'Customer')}</span>
                        <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Composer */}
          <div className="p-3 border-t border-slate-200 bg-white space-y-2">
            {/* Mode Selector & Quick Tools */}
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsInternalNote(false)}
                  className={`px-3 py-1 rounded-md font-medium transition ${
                    !isInternalNote
                      ? 'bg-navy text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Reply to Customer ({activeConv?.channel || 'WEB'})
                </button>
                <button
                  type="button"
                  onClick={() => setIsInternalNote(true)}
                  className={`px-3 py-1 rounded-md font-medium transition ${
                    isInternalNote
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  🔒 Internal Note
                </button>
              </div>

              {/* Canned Replies Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowTemplateMenu(!showTemplateMenu)}
                  className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1 rounded flex items-center gap-1 font-medium"
                >
                  <FileText className="w-3.5 h-3.5" /> Canned Replies
                </button>

                {showTemplateMenu && (
                  <div className="absolute right-0 bottom-full mb-2 w-72 bg-white border border-slate-200 rounded-lg shadow-xl p-2 z-50 text-xs space-y-1">
                    <p className="font-bold text-slate-700 px-2 py-1 border-b border-slate-100">
                      Select Response Template:
                    </p>
                    {templates.map((tmpl) => (
                      <div key={tmpl.id} className="p-2 hover:bg-slate-50 rounded flex flex-col gap-1 border-b border-slate-50 last:border-none">
                        <span className="font-medium text-slate-800">{tmpl.name}</span>
                        <div className="flex items-center gap-2 text-[10px]">
                          <button
                            onClick={() => handleApplyTemplate(tmpl, 'en')}
                            className="bg-sky-50 text-sky-700 hover:bg-sky-100 px-2 py-0.5 rounded font-semibold"
                          >
                            English
                          </button>
                          <button
                            onClick={() => handleApplyTemplate(tmpl, 'bn')}
                            className="bg-emerald-50 text-emerald-700 hover:bg-emerald-100 px-2 py-0.5 rounded font-semibold"
                          >
                            বাংলা (Bengali)
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Input & Send Button */}
            <div className="flex items-end gap-2">
              <textarea
                rows={3}
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                    handleSendMessage();
                  }
                }}
                placeholder={
                  isInternalNote
                    ? 'Write an internal note for team members (will not be seen by customer)...'
                    : `Type reply to send via ${activeConv?.channel || 'chat'} (Ctrl+Enter to send)...`
                }
                className={`flex-1 p-2.5 text-xs border rounded-md focus:outline-none focus:ring-1 resize-none ${
                  isInternalNote
                    ? 'border-amber-300 bg-amber-50/40 focus:ring-amber-500'
                    : 'border-slate-200 focus:ring-teal'
                }`}
              />
              <button
                type="button"
                onClick={handleSendMessage}
                disabled={sending || !replyText.trim()}
                className={`px-4 py-2.5 rounded-md font-bold text-xs flex items-center gap-1.5 transition ${
                  isInternalNote
                    ? 'bg-amber-600 hover:bg-amber-700 text-white'
                    : 'bg-navy hover:bg-navy-light text-white'
                } disabled:opacity-50`}
              >
                <Send className="w-3.5 h-3.5" />
                {sending ? 'Sending...' : isInternalNote ? 'Post Note' : 'Send'}
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Customer 360 Summary */}
        <div className="hidden lg:flex w-80 bg-white flex-col border-l border-slate-200 overflow-y-auto p-4 space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Customer Profile</h3>
            {customer ? (
              <div className="mt-2 space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-sm text-slate-900">{customer.name}</span>
                  {customer.isVip && (
                    <span className="bg-rose-100 text-rose-800 text-[10px] font-extrabold px-1.5 py-0.5 rounded">
                      VIP
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-600">📱 {customer.maskedPhone}</p>
                <p className="text-xs text-slate-600">✉️ {customer.maskedEmail}</p>
                <div className="flex items-center gap-1 pt-1">
                  <span className="text-[10px] text-slate-400">Marketing Consent:</span>
                  <span className={`text-[10px] font-bold ${customer.consentMarketing ? 'text-teal' : 'text-slate-400'}`}>
                    {customer.consentMarketing ? 'Opted In' : 'No Consent'}
                  </span>
                </div>
                <div className="pt-2">
                  <Link
                    href={`/admin/crm/customers/${customer.id}`}
                    className="text-xs text-teal hover:underline flex items-center gap-1 font-semibold"
                  >
                    View 360° Profile <ExternalLink className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 mt-2">No linked customer record.</p>
            )}
          </div>

          {/* Quick Metrics */}
          {customer && (
            <div className="grid grid-cols-2 gap-2 text-center">
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase">Total Trips</span>
                <p className="text-sm font-bold text-slate-800">{customer.totalBookingsCount}</p>
              </div>
              <div className="p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="text-[10px] text-slate-500 uppercase">Lifetime Value</span>
                <p className="text-sm font-bold text-teal">৳ {customer.lifetimeValueBDT.toLocaleString()}</p>
              </div>
            </div>
          )}

          {/* Linked Recent Bookings */}
          <div>
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Recent Bookings</h4>
            {recentBookings.length === 0 ? (
              <p className="text-xs text-slate-400">No booking records found.</p>
            ) : (
              <div className="space-y-2">
                {recentBookings.map((b) => (
                  <div key={b.id} className="p-2.5 bg-slate-50 rounded border border-slate-100 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-navy">{b.bookingReference}</span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        {b.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 truncate">
                      {b.items?.[0]?.title || `${b.bookingType} Booking`}
                    </p>
                    <div className="flex items-center justify-between text-[10px] text-slate-400">
                      <span>৳ {b.totalAmount.toLocaleString()}</span>
                      <span>{new Date(b.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Active Support Tickets */}
          <div>
            <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Support Tickets</h4>
            {activeConv?.supportTickets && activeConv.supportTickets.length > 0 ? (
              <div className="space-y-1.5">
                {activeConv.supportTickets.map((t) => (
                  <div key={t.id} className="p-2 bg-slate-50 rounded border border-slate-100 text-xs flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-800">{t.ticketNumber}</span>
                      <p className="text-[10px] text-slate-500">{t.category}</p>
                    </div>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                      {t.status}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400">No open tickets for this thread.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
