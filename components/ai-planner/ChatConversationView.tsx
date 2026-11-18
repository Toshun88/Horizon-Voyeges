'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  Mic,
  MicOff,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Bot,
  User,
  ShieldCheck,
  CheckCircle2,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';

interface MessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  isStreaming?: boolean;
}

interface ChatConversationViewProps {
  onSendMessage: (text: string) => Promise<void>;
  onRefinePlan: (instruction: string) => Promise<void>;
  isSending?: boolean;
  hasActivePlan?: boolean;
}

export function ChatConversationView({
  onSendMessage,
  onRefinePlan,
  isSending,
  hasActivePlan,
}: ChatConversationViewProps) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<MessageItem[]>([
    {
      id: 'msg-welcome',
      role: 'assistant',
      content: isBn
        ? 'আসসালামু আলাইকুম! আমি দিগন্ত ভয়েজেস-এর এআই ট্রাভেল আর্কিটেক্ট। আপনি কোথায় ভ্রমণ করতে চান, কত দিনের ট্রিপ, বাজেট বা কোনো বিশেষ পছন্দ আছে কি? আমাকে জানান, আমি লাইভ ফ্লাইট ও হোটেল তথ্যের ভিত্তিতে আপনার জন্য প্রামাণ্য ভ্রমণ সূচি তৈরি করে দেব।'
        : 'Hello! I am Horizon Voyages\' AI Travel Architect. Tell me where you would like to go, duration, budget, or party size—and I will craft an actionable, grounded itinerary with verified transport and hotel inventory.',
    },
  ]);

  const [isListening, setIsListening] = useState(false);
  const [feedbackGiven, setFeedbackGiven] = useState<Record<string, 'HELPFUL' | 'NOT_HELPFUL'>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const starterChips = [
    { label: isBn ? 'কক্সবাজারে ৩ দিন (২০,০০০ ৳)' : '3 days in Cox\'s Bazar under 20,000 BDT', prompt: 'Create a 3-day budget itinerary for Cox\'s Bazar under 20,000 BDT for 2 travelers' },
    { label: isBn ? 'সিলেট চা বাগান পারিবারিক ট্রিপ' : 'Family weekend in Sylhet tea gardens', prompt: 'Plan a relaxing 3-day family weekend trip to Sylhet and Sreemangal tea estates' },
    { label: isBn ? 'সাজেক ভ্যালি মেঘের দেশে ৪ দিন' : 'Romantic Sajek Valley 4-day escape', prompt: 'Design a 4-day romantic couple trip to Sajek Valley and Chittagong Hill Tracts' },
    { label: isBn ? '১০ দিনের ওমরাহ বাজেট পরিকল্পনা' : '10-day Umrah & Makkah/Madinah plan', prompt: 'Plan a 10-day Umrah journey to Makkah and Madinah with spiritual ziyarah' },
  ];

  const refinementChips = [
    { label: '💰 ' + (isBn ? 'বাজেট কমান (Make it cheaper)' : 'Make it cheaper'), text: 'make it cheaper and more budget friendly' },
    { label: '🏖️ ' + (isBn ? 'একটি সমুদ্র সৈকত দিন যোগ করুন' : 'Add a beach day'), text: 'add a dedicated relaxing beach day' },
    { label: '🔄 ' + (isBn ? '২য় ও ৩য় দিনের রুটিন বদলান' : 'Swap day 2 and 3'), text: 'swap day 2 and 3' },
    { label: '🚶‍♂️ ' + (isBn ? 'কম হাঁটার ব্যবস্থা (Less walking)' : 'Less walking'), text: 'less walking and senior accessible pacing' },
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  // Speech Recognition hook
  const handleVoiceInput = () => {
    if (typeof window === 'undefined') return;
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(isBn ? 'আপনার ব্রাউজার ভয়েস ইনপুট সমর্থন করে না।' : 'Voice recognition is not supported in this browser.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = isBn ? 'bn-BD' : 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => setIsListening(true);
      recognition.onend = () => setIsListening(false);
      recognition.onerror = () => setIsListening(false);

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      };

      recognition.start();
    } catch (err) {
      console.error('Voice input error:', err);
      setIsListening(false);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || input).trim();
    if (!text || isSending) return;

    setInput('');
    const userMsgId = `user-${Date.now()}`;
    setMessages((prev) => [...prev, { id: userMsgId, role: 'user', content: text }]);

    try {
      await onSendMessage(text);
    } catch {
      // error handled in parent
    }
  };

  const handleFeedback = async (messageId: string, rating: 'HELPFUL' | 'NOT_HELPFUL') => {
    setFeedbackGiven((prev) => ({ ...prev, [messageId]: rating }));
    try {
      await fetch('/api/planner/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageId, rating }),
      });
    } catch {
      // ignore
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 flex flex-col h-[650px] shadow-sm overflow-hidden">
      {/* Chat Header */}
      <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-brand-navy flex items-center justify-center text-brand-orange">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-brand-navy flex items-center gap-1.5">
              <span>Horizon AI Travel Architect</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </h4>
            <p className="text-[10px] text-slate-500">Live verified inventory grounding active</p>
          </div>
        </div>

        <span className="text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1">
          <ShieldCheck className="w-3 h-3" />
          <span>Zero Fabricated Fares</span>
        </span>
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-7 h-7 rounded-full bg-brand-navy text-brand-orange flex items-center justify-center shrink-0 text-xs">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}

              <div className={`space-y-1.5 max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                  className={`p-3.5 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-wrap ${
                    isUser
                      ? 'bg-brand-navy text-white rounded-tr-xs'
                      : 'bg-slate-100 text-slate-800 rounded-tl-xs border border-slate-200/60'
                  }`}
                >
                  {msg.content}
                </div>

                {/* Assistant Feedback Controls */}
                {!isUser && msg.id !== 'msg-welcome' && (
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 pl-1">
                    <span>Helpful?</span>
                    <button
                      onClick={() => handleFeedback(msg.id, 'HELPFUL')}
                      className={`p-1 rounded hover:bg-slate-100 cursor-pointer ${
                        feedbackGiven[msg.id] === 'HELPFUL' ? 'text-emerald-600 font-bold' : ''
                      }`}
                      title="Helpful"
                    >
                      <ThumbsUp className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => handleFeedback(msg.id, 'NOT_HELPFUL')}
                      className={`p-1 rounded hover:bg-slate-100 cursor-pointer ${
                        feedbackGiven[msg.id] === 'NOT_HELPFUL' ? 'text-rose-500 font-bold' : ''
                      }`}
                      title="Not helpful"
                    >
                      <ThumbsDown className="w-3 h-3" />
                    </button>
                    {feedbackGiven[msg.id] && (
                      <span className="text-[10px] text-emerald-600 font-semibold flex items-center gap-0.5">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Thanks!</span>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {isUser && (
                <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 text-xs font-bold">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-center gap-2.5 text-xs text-slate-500 py-2">
            <div className="w-7 h-7 rounded-full bg-brand-navy text-brand-orange flex items-center justify-center animate-spin">
              <RefreshCw className="w-3.5 h-3.5" />
            </div>
            <span className="animate-pulse">Horizon AI is analyzing routes & live inventory...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Starter / Refinement Chips */}
      <div className="px-4 py-2 bg-slate-50/60 border-t border-slate-100 space-y-2">
        {hasActivePlan ? (
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
              {isBn ? 'পরিকল্পনা পরিবর্তন করুন (Refine Plan)' : 'Quick Refinements:'}
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {refinementChips.map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onRefinePlan(chip.text)}
                  disabled={isSending}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-brand-orange text-[11px] font-semibold text-slate-700 whitespace-nowrap transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
              {isBn ? 'উদাহরণ ও অনুপ্রেরণা:' : 'Starter Suggestions:'}
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {starterChips.map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(chip.prompt)}
                  disabled={isSending}
                  className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:border-brand-navy text-[11px] font-semibold text-slate-700 whitespace-nowrap transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Input Form Bar */}
      <div className="p-3 bg-white border-t border-slate-100 flex items-center gap-2">
        <button
          type="button"
          onClick={handleVoiceInput}
          className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
            isListening
              ? 'bg-rose-50 border-rose-300 text-rose-600 animate-pulse'
              : 'border-slate-200 text-slate-500 hover:bg-slate-100'
          }`}
          title={isListening ? 'Listening...' : 'Voice input'}
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSend();
            }
          }}
          placeholder={
            isBn
              ? 'কোথায় যেতে চান? বা "বাজেট কমান", "সমুদ্র সৈকত যোগ করুন" লিখুন...'
              : 'Ask a travel question or say "Make it cheaper", "Add beach day"...'
          }
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy/20 focus:border-brand-navy"
          disabled={isSending}
        />

        <button
          type="button"
          onClick={() => handleSend()}
          disabled={isSending || !input.trim()}
          className="p-2.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold transition-all cursor-pointer disabled:opacity-40 min-h-[40px] min-w-[40px] flex items-center justify-center"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default ChatConversationView;
