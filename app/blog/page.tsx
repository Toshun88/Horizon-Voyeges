import React from 'react';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { BookOpen, Clock, ArrowRight, User } from 'lucide-react';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Travel Inspiration & Guides | Horizon Voyages Blog',
  description: 'In-depth travel guides for Bangladesh, Cox\'s Bazar secrets, Sajek Valley cloud handbooks, Umrah procedures, and Thailand visa step-by-step guides.',
};

export default async function BlogListPage() {
  const posts = await prisma.blogPost.findMany({
    orderBy: { publishedAt: 'desc' },
  });

  return (
    <div className="bg-brand-bg min-h-screen pb-20">
      <div className="bg-brand-navy text-white py-14 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <span className="text-brand-orange text-xs font-bold uppercase tracking-wider block mb-1">
            Horizon Travel Insights
          </span>
          <h1 className="text-3xl sm:text-5xl font-extrabold text-white">
            Travel Inspiration & Guides
          </h1>
          <p className="text-slate-300 text-sm mt-2 max-w-xl">
            Curated insider tips, destination walkthroughs, packing advice, and official embassy visa guides written by our local travel editors.
          </p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((post) => (
            <article
              key={post.id}
              className="group bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-card hover:shadow-card-hover hover:border-brand-orange transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="relative h-52 w-full overflow-hidden bg-slate-100">
                  <img
                    src={post.coverImage}
                    alt={post.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <span className="absolute top-3 left-3 bg-brand-navy/90 backdrop-blur-sm px-2.5 py-1 rounded-lg text-xs font-bold text-white shadow-sm">
                    {post.category}
                  </span>
                </div>

                <div className="p-6">
                  <div className="flex items-center gap-2 text-xs text-slate-400 mb-2">
                    <span>{post.publishedAt}</span>
                    <span>&bull;</span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{post.readTime}</span>
                    </span>
                  </div>

                  <h2 className="font-extrabold text-slate-900 text-lg group-hover:text-brand-orange transition-colors line-clamp-2 leading-snug">
                    {post.title}
                  </h2>

                  <p className="text-xs text-slate-600 mt-2.5 line-clamp-3 leading-relaxed">
                    {post.excerpt}
                  </p>
                </div>
              </div>

              <div className="p-6 pt-0 flex items-center justify-between border-t border-slate-100 mt-2">
                <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-brand-teal" />
                  <span>{post.author}</span>
                </span>

                <Link
                  href={`/blog/${post.slug}`}
                  className="inline-flex items-center gap-1 text-xs font-bold text-brand-navy group-hover:text-brand-orange transition-colors"
                >
                  <span>Read Article</span>
                  <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}
