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
      label: isBn ? '🎓 কক্সবাজার র‍্যাগ ট্যুর (৪০ জন, ৩ দিন)' : "🎓 40 students Rag Tour to Cox's Bazar (3d)",
      prompt: "40 students University Rag Tour to Cox's Bazar for 3 days under 5,500 per person from Dhaka",
    },
    {
      label: isBn ? '⛰️ সাজেক ব্যাচ ট্যুর (৩০ বন্ধু, ৩ দিন)' : '⛰️ 30 friends batch tour to Sajek Valley',
      prompt: '30 friends batch tour to Sajek Valley for 3 days by bus from Dhaka',
    },
    {
      label: isBn ? '📚 সিলেট স্টাডি ট্যুর (৫০ শিক্ষার্থী, ট্রেন)' : '📚 50 students Dept. Study Tour to Sylhet',
      prompt: '50 students Dept Study Tour to Sylhet & Sreemangal for 3 days by train',
    },
    {
      label: isBn ? '🚢 সুন্দরবন গ্রুপ ক্রুজ (৩০ জন, ৩ দিন)' : '🚢 30 people Sundarbans group cruise',
      prompt: '30 members Sundarbans group ship cruise for 3 days from Khulna',
    },
  ];

  const refinementChips = [
    { label: '💰 ' + (isBn ? 'জনপ্রতি খরচ কমান' : 'Lower cost per person'), text: 'Make it cheaper per person' },
    { label: '🔥 ' + (isBn ? 'বনফায়ার ও BBQ যোগ' : 'Add Bonfire & Gala Night'), text: 'Add bonfire BBQ and cultural gala night' },
    { label: '🏏 ' + (isBn ? 'খেলা ও ফটোশুট যোগ' : 'Add Sports & Photo Shoot'), text: 'Add batch jersey photo shoot and group cricket match' },
    { label: '➕ ' + (isBn ? '১ দিন বাড়ান' : 'Add 1 more day'), text: 'Add a day to our group tour' },
    { label: '🔄 ' + (isBn ? 'দিন ২ ও ৩ বদলান' : 'Swap Day 2 & 3'), text: 'Swap day 2 and 3' },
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
      {/* Group Assistant Header */}
      <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-brand-navy flex items-center justify-center text-brand-orange">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-extrabold text-brand-navy flex items-center gap-1.5">
              <span>{isBn ? 'এআই গ্রুপ ও র‍্যাগ ট্যুর অ্যাসিস্ট্যান্ট' : 'Group & Rag Tour AI Assistant'}</span>
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
            </h3>
            <p className="text-[11px] text-slate-500">
              {hasActivePlan
                ? isBn
                  ? 'আপনার গ্রুপ প্ল্যানে কিছু যোগ বা পরিবর্তন করতে লিখুন'
                  : 'Ask to adjust fees, add bonfire night, or change transport'
                : isBn
                ? 'সদস্য সংখ্যা, গন্তব্য ও জনপ্রতি বাজেট লিখুন'
                : 'e.g. "40 students Rag Tour to Sajek for 3 days under 5,500 per person"'}
            </p>
          </div>
        </div>
      </div>

      {/* Messages Feed */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-2.5 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
          >
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                msg.role === 'user'
                  ? 'bg-brand-orange text-brand-navy'
                  : 'bg-brand-navy text-white'
              }`}
            >
              {msg.role === 'user' ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
            </div>

            <div className={`max-w-[82%] space-y-1 ${msg.role === 'user' ? 'items-end flex flex-col' : ''}`}>
              <div
                className={`p-3.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-brand-navy text-white rounded-tr-none shadow-xs'
                    : 'bg-slate-50 text-slate-800 border border-slate-100 rounded-tl-none'
                }`}
              >
                {msg.content}
              </div>

              {msg.role === 'assistant' && msg.id !== 'msg-welcome' && (
                <div className="flex items-center gap-2 pl-1 text-[10px] text-slate-400">
                  <button
                    type="button"
                    onClick={() => handleFeedback(msg.id, 'HELPFUL')}
                    className={`hover:text-emerald-600 flex items-center gap-0.5 cursor-pointer ${
                      feedbackGiven[msg.id] === 'HELPFUL' ? 'text-emerald-600 font-bold' : ''
                    }`}
                  >
                    <ThumbsUp className="w-3 h-3" />
                    <span>Helpful</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFeedback(msg.id, 'NOT_HELPFUL')}
                    className={`hover:text-rose-600 flex items-center gap-0.5 cursor-pointer ${
                      feedbackGiven[msg.id] === 'NOT_HELPFUL' ? 'text-rose-600 font-bold' : ''
                    }`}
                  >
                    <ThumbsDown className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}

        {isSending && (
          <div className="flex items-center gap-2 text-xs text-slate-500 animate-pulse pl-9">
            <RefreshCw className="w-3.5 h-3.5 animate-spin text-brand-orange" />
            <span>{isBn ? 'গ্রুপ প্ল্যান তৈরি হচ্ছে...' : 'Planning your group itinerary...'}</span>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Voice Notice */}
      {voiceError && (
        <div className="mx-3 mb-2 px-3 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
          {voiceError}
        </div>
      )}

      {/* Action Chips */}
      <div className="px-3.5 py-2.5 border-t border-slate-100 bg-slate-50/70 space-y-1.5">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
          {hasActivePlan
            ? isBn
              ? 'দ্রুত পরিবর্তন করুন:'
              : 'Quick edits for your group:'
            : isBn
            ? 'জনপ্রিয় র‍্যাগ / গ্রুপ ট্যুর উদাহরণ:'
            : 'Try a group / Rag Tour example:'}
        </span>
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
          {(hasActivePlan ? refinementChips : starterChips).map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={isSending}
              onClick={() => {
                if (hasActivePlan && 'text' in chip) {
                  onRefinePlan(chip.text);
                } else if ('prompt' in chip) {
                  handleSend(chip.prompt);
                }
              }}
              className="px-3 py-1.5 rounded-full bg-white border border-slate-200 hover:border-brand-orange hover:text-brand-navy text-[11px] font-semibold text-slate-700 whitespace-nowrap transition-all cursor-pointer shrink-0 disabled:opacity-50"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chat Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="p-3 bg-white border-t border-slate-100 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={handleVoiceInput}
          className={`p-2.5 rounded-xl border transition-colors shrink-0 cursor-pointer ${
            isListening
              ? 'bg-rose-500 text-white border-rose-500 animate-pulse'
              : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
          }`}
          title="Voice Input"
          aria-label="Voice Input"
        >
          {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            hasActivePlan
              ? isBn
                ? 'যেমন: "বনফায়ার যোগ করুন" বা "জনপ্রতি খরচ কমান"'
                : 'e.g. "Add bonfire night" or "Lower per person fee"'
              : isBn
              ? 'যেমন: "৪০ জন ছাত্র নিয়ে সাজেক ৩ দিনের র‍্যাগ ট্যুর"'
              : 'e.g. "40 students Rag Tour to Cox\'s Bazar for 3 days"'
          }
          className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-brand-navy/20 focus:bg-white transition-all"
        />

        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="p-2.5 px-4 rounded-xl bg-brand-navy hover:bg-brand-navy-light disabled:opacity-40 text-white font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer shrink-0"
        >
          <Send className="w-4 h-4" />
          <span className="hidden sm:inline">{isBn ? 'পাঠান' : 'Send'}</span>
        </button>
      </form>
    </div>
  );
}

export default ChatConversationView;
