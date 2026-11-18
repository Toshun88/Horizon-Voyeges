'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { BookOpen, Clock, ArrowRight } from 'lucide-react';
import { useTranslation } from '@/lib/translations';

export interface BlogPostSummary {
  id: string;
  slug: string;
  title: string;
  titleBn: string;
  excerpt: string;
  excerptBn: string;
  author: string;
  category: string;
  readTime: string;
  coverImage: string;
  publishedAt: string;
}

export function BlogPreview({ posts }: { posts: BlogPostSummary[] }) {
  const { t, locale } = useTranslation();

  const formatBlogDate = (dateStr: string, loc: string) => {
    try {
      const d = new Date(dateStr);
      return isNaN(d.getTime())
        ? dateStr
        : d.toLocaleDateString(loc === 'bn' ? 'bn-BD' : 'en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          });
    } catch {
      return dateStr;
    }
  };

  return (
    <section className="py-14 bg-white border-b border-slate-100">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-brand-navy text-xs font-bold mb-2">
              <BookOpen className="w-3.5 h-3.5 text-brand-teal" />
              <span>Horizon Travel Magazine</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-brand-navy">
              {t('home.blogTitle')}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {t('home.blogSub')}
            </p>
          </div>

          <Link
            href="/blog"
            className="inline-flex items-center gap-1 text-sm font-bold text-brand-navy hover:text-brand-orange transition-colors"
          >
            <span>Read All Articles (8)</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {/* 3 Articles Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {posts.slice(0, 3).map((post) => (
            <article
              key={post.id}
              className="group bg-white rounded-2xl border border-slate-200/80 hover:border-brand-orange overflow-hidden shadow-card hover:shadow-card-hover transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="relative h-48 w-full overflow-hidden bg-slate-100">
                  <Image
                    src={post.coverImage}
                    alt={post.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <span className="absolute top-3 left-3 bg-brand-navy/90 backdrop-blur-sm px-2.5 py-1 rounded-lg text-xs font-bold text-white shadow-sm">
                    {post.category}
                  </span>
                </div>

                <div className="p-5">
                  <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                    <span>{formatBlogDate(post.publishedAt, locale)}</span>
                    <span>&bull;</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{post.readTime}</span>
                    </span>
                  </div>

                  <h3 className="font-bold text-slate-900 text-base group-hover:text-brand-orange transition-colors line-clamp-2 leading-snug">
                    {locale === 'bn' ? post.titleBn : post.title}
                  </h3>

                  <p className="text-xs text-slate-600 mt-2 line-clamp-3 leading-relaxed">
                    {locale === 'bn' ? post.excerptBn : post.excerpt}
                  </p>
                </div>
              </div>

              <div className="p-5 pt-0">
                <Link
                  href={`/blog/${post.slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-navy group-hover:text-brand-orange transition-colors"
                >
                  <span>Continue Reading</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export default BlogPreview;
