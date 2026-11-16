'use client';

import React, { useState } from 'react';
import { Star, CheckCircle, Quote, ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from '@/lib/translations';

interface ReviewItem {
  id: string;
  authorName: string;
  authorLocation: string;
  rating: number;
  comment: string;
  bookingType: string;
  date: string;
  verified: boolean;
}

export function ReviewsSlider({ reviews }: { reviews: ReviewItem[] }) {
  const { t } = useTranslation();
  const [currentIndex, setCurrentIndex] = useState(0);

  const prev = () => {
    setCurrentIndex((prev) => (prev === 0 ? reviews.length - 1 : prev - 1));
  };

  const next = () => {
    setCurrentIndex((prev) => (prev === reviews.length - 1 ? 0 : prev + 1));
  };

  return (
    <section className="py-14 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-10 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold mb-2">
              <CheckCircle className="w-3.5 h-3.5" />
              <span>4.9 / 5.0 Average Rating</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
              {t('home.reviewsTitle')}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {t('home.reviewsSub')}
            </p>
          </div>

          {/* Navigation Arrows */}
          <div className="flex items-center gap-2">
            <button
              onClick={prev}
              className="w-10 h-10 rounded-full border border-slate-200 hover:border-brand-navy hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors"
              aria-label="Previous review"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={next}
              className="w-10 h-10 rounded-full border border-slate-200 hover:border-brand-navy hover:bg-slate-50 flex items-center justify-center text-slate-600 transition-colors"
              aria-label="Next review"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 3 Active Review Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[0, 1, 2].map((offset) => {
            const index = (currentIndex + offset) % reviews.length;
            const review = reviews[index];
            if (!review) return null;

            return (
              <div
                key={review.id}
                className="bg-slate-50/80 rounded-2xl p-6 border border-slate-200/80 shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-1">
                      {Array.from({ length: review.rating }).map((_, i) => (
                        <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 bg-white px-2 py-0.5 rounded border border-slate-200">
                      {review.bookingType}
                    </span>
                  </div>

                  <Quote className="w-6 h-6 text-brand-orange/40 mb-2" />
                  <p className="text-xs sm:text-sm text-slate-700 leading-relaxed italic">
                    "{review.comment}"
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200/80 flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">
                      {review.authorName}
                    </h4>
                    <span className="text-xs text-slate-500">
                      {review.authorLocation}
                    </span>
                  </div>

                  {review.verified && (
                    <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded">
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Verified</span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export default ReviewsSlider;
