'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  Mic,
  MicOff,
  ThumbsUp,
  ThumbsDown,
  RefreshCw,
  Bot,
  User,
  CheckCircle2,
} from 'lucide-react';
import { useTranslation } from '@/lib/translations';

export interface ChatMessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface ChatConversationViewProps {
  messages: ChatMessageItem[];
  onSendMessage: (text: string) => Promise<void>;
  onRefinePlan: (instruction: string) => Promise<void>;
  isSending?: boolean;
  hasActivePlan?: boolean;
}

export function ChatConversationView({
  messages,
  onSendMessage,
  onRefinePlan,
  isSending,
  hasActivePlan,
}: ChatConversationViewProps) {
  const { locale } = useTranslation();
  const isBn = locale === 'bn';

  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [feedbackGiven, setFeedbackGiven] = useState<Record<string, 'HELPFUL' | 'NOT_HELPFUL'>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const starterChips = [
    {
      label: isBn ? 'কক্সবাজার ৩ দিন (৳২০,০০০)' : "3 days in Cox's Bazar under 20,000 BDT",
      prompt: "Plan a 3-day budget trip to Cox's Bazar under 20,000 BDT for 2 people",
    },
    {
      label: isBn ? 'সিলেট চা বাগান ৩ দিন' : '3-day family trip to Sylhet',
      prompt: 'Plan a relaxing 3-day family trip to Sylhet and Sreemangal tea gardens',
    },
    {
      label: isBn ? 'সাজেক ভ্যালি ৪ দিন' : '4-day romantic Sajek Valley trip',
      prompt: 'Plan a 4-day romantic couple trip to Sajek Valley by bus',
    },
    {
      label: isBn ? '১০ দিনের ওমরাহ ট্রিপ' : '10-day Umrah plan',
      prompt: 'Plan a 10-day Umrah trip to Makkah and Madinah for 2 adults',
    },
  ];

  const refinementChips = [
    { label: '💰 ' + (isBn ? 'খরচ কমান' : 'Make it cheaper'), text: 'Make it cheaper' },
    { label: '➕ ' + (isBn ? '১ দিন বাড়ান' : 'Add 1 more day'), text: 'Add a day to my trip' },
    { label: '🔄 ' + (isBn ? 'দিন ২ ও ৩ বদলান' : 'Swap Day 2 & 3'), text: 'Swap day 2 and 3' },
    { label: '♿ ' + (isBn ? 'কম হাঁটা' : 'Less walking'), text: 'Less walking and senior friendly' },
    { label: '🍽️ ' + (isBn ? 'ভালো খাবার যোগ করুন' : 'Add local food stop'), text: 'Add a Halal local food experience' },
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isSending]);

  const handleVoiceInput = () => {
    if (typeof window === 'undefined') return;
    setVoiceError(null);
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setVoiceError(
        isBn
          ? 'এই ব্রাউজারে ভয়েস ইনপুট সমর্থিত নয়।'
          : 'Voice input is not supported in this browser.'
      );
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
    } catch {
      setIsListening(false);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend ?? input).trim();
    if (!text || isSending) return;
    setInput('');
    await onSendMessage(text);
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
      // ignore non-critical telemetry error
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 flex flex-col h-[580px] shadow-sm overflow-hidden">
      {/* Simple Chat Header */}
      <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-brand-navy flex items-center justify-center text-brand-orange">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-extrabold text-brand-navy flex items-center gap-1.5">
              <span>{isBn ? 'এআই ট্রিপ অ্যাসিস্ট্যান্ট' : 'AI Trip Assistant'}</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </h3>
            <p className="text-[11px] text-slate-500">
              {hasActivePlan
                ? isBn
                  ? 'আপনার প্ল্যান পরিবর্তন করতে যেকোনো কিছু লিখুন'
                  : 'Ask me to edit your plan or plan a new destination'
                : isBn
                ? 'কোথায়, কত দিন ও কত বাজেটে যেতে চান লিখুন'
                : 'Describe your trip in plain words — e.g. "3 days in Sylhet under 20k"'}
            </p>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {!isUser && (
                <div className="w-7 h-7 rounded-full bg-brand-navy text-brand-orange flex items-center justify-center shrink-0">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}

              <div className={`space-y-1 max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                  className={`p-3 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                    isUser
                      ? 'bg-brand-navy text-white rounded-tr-xs'
                      : 'bg-slate-100 text-slate-800 rounded-tl-xs border border-slate-200/60'
                  }`}
                >
                  {msg.content}
                </div>

                {!isUser && msg.id !== 'msg-welcome' && (
                  <div className="flex items-center gap-2 text-[11px] text-slate-400 pl-1">
                    <span>{isBn ? 'সহায়ক ছিল?' : 'Helpful?'}</span>
                    <button
                      type="button"
                      onClick={() => handleFeedback(msg.id, 'HELPFUL')}
                      className={`p-1 rounded hover:bg-slate-100 cursor-pointer ${
                        feedbackGiven[msg.id] === 'HELPFUL' ? 'text-emerald-600' : ''
                      }`}
                      title="Helpful"
                    >
                      <ThumbsUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleFeedback(msg.id, 'NOT_HELPFUL')}
                      className={`p-1 rounded hover:bg-slate-100 cursor-pointer ${
                        feedbackGiven[msg.id] === 'NOT_HELPFUL' ? 'text-rose-500' : ''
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
                <div className="w-7 h-7 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5" />
                </div>
              )}
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-center gap-2.5 text-xs text-slate-500 py-1">
            <div className="w-7 h-7 rounded-full bg-brand-navy text-brand-orange flex items-center justify-center animate-spin">
              <RefreshCw className="w-3.5 h-3.5" />
            </div>
            <span className="animate-pulse font-medium">
              {isBn
                ? 'ফ্লাইট, হোটেল ও ভ্রমণ সূচি তৈরি হচ্ছে...'
                : 'Finding flights, hotels & updating your plan...'}
            </span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Quick Chips */}
      <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-100">
        {hasActivePlan ? (
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
              {isBn ? '১-ক্লিকে পরিবর্তন করুন:' : 'One-Click Changes:'}
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {refinementChips.map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onRefinePlan(chip.text)}
                  disabled={isSending}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-brand-orange text-[11px] font-semibold text-slate-700 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
              {isBn ? 'উদাহরণ ক্লিক করুন:' : 'Try an Example:'}
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {starterChips.map((chip, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleSend(chip.prompt)}
                  disabled={isSending}
                  className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-brand-navy text-[11px] font-semibold text-slate-700 whitespace-nowrap transition-colors cursor-pointer disabled:opacity-50"
                >
                  {chip.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {voiceError && (
        <div className="px-4 py-1.5 bg-amber-50 text-[11px] text-amber-800 border-t border-amber-200">
          {voiceError}
        </div>
      )}

      {/* Input Bar */}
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
            hasActivePlan
              ? isBn
                ? 'লিখুন যেমন: "বাজেট কমান", "১ দিন বাড়ান", "দুবাই ৪ দিন"...'
                : 'Type e.g. "Make it cheaper", "Add a day", or "Plan 4 days in Dubai"...'
              : isBn
              ? 'লিখুন যেমন: "কক্সবাজার ৩ দিন ২০,০০০ টাকায়"...'
              : 'Type e.g. "3 days in Cox\'s Bazar under 20,000 BDT"...'
          }
          className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy/20 focus:border-brand-navy"
          disabled={isSending}
        />

        <button
          type="button"
          onClick={() => handleSend()}
          disabled={isSending || !input.trim()}
          className="p-2.5 rounded-xl bg-brand-navy hover:bg-brand-navy-light text-white font-bold transition-all cursor-pointer disabled:opacity-40 min-h-[40px] min-w-[40px] flex items-center justify-center"
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default ChatConversationView;
