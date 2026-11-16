import React from 'react';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { Clock, User, Calendar, Tag, ArrowLeft, Share2, MessageCircle } from 'lucide-react';
import type { Metadata } from 'next';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({
    where: { slug },
  });

  if (!post) {
    return { title: 'Article Not Found | Horizon Voyages' };
  }

  return {
    title: `${post.title} | Horizon Voyages Travel Guide`,
    description: post.excerpt,
    authors: [{ name: post.author }],
    openGraph: {
      title: post.title,
      description: post.excerpt,
      images: [post.coverImage],
      type: 'article',
      publishedTime: post.publishedAt,
      authors: [post.author],
    },
  };
}

export default async function BlogPostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await prisma.blogPost.findUnique({
    where: { slug },
  });

  if (!post) {
    notFound();
  }

  // Related posts
  const relatedPosts = await prisma.blogPost.findMany({
    where: { slug: { not: slug } },
    take: 2,
  });

  // JSON-LD structured data for article
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.title,
    description: post.excerpt,
    image: post.coverImage,
    author: {
      '@type': 'Person',
      name: post.author,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Horizon Voyages',
      logo: {
        '@type': 'ImageObject',
        url: 'https://horizonvoyages.com/logo.png',
      },
    },
    datePublished: post.publishedAt,
  };

  return (
    <article className="bg-brand-bg min-h-screen pb-20">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />

      {/* Top Banner with Cover Image */}
      <div className="relative h-80 sm:h-96 md:h-[420px] w-full bg-brand-navy overflow-hidden">
        <img
          src={post.coverImage}
          alt={post.title}
          className="w-full h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-navy via-brand-navy/50 to-transparent flex flex-col justify-end p-6 sm:p-12 max-w-4xl mx-auto">
          <Link
            href="/blog"
            className="text-xs font-bold text-slate-300 hover:text-white flex items-center gap-1.5 mb-4"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Articles</span>
          </Link>

          <span className="px-3 py-1 rounded-full bg-brand-orange text-white text-xs font-extrabold uppercase tracking-wider w-fit mb-3">
            {post.category}
          </span>

          <h1 className="text-2xl sm:text-4xl font-extrabold text-white leading-tight">
            {post.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-300 mt-4">
            <span className="flex items-center gap-1.5 font-bold text-white">
              <User className="w-3.5 h-3.5 text-brand-teal" />
              <span>{post.author}</span>
            </span>
            <span>&bull;</span>
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" />
              <span>{post.publishedAt}</span>
            </span>
            <span>&bull;</span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" />
              <span>{post.readTime}</span>
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="bg-white rounded-3xl p-6 sm:p-12 border border-slate-200 shadow-sm space-y-6">
          {/* Excerpt Lead */}
          <p className="text-base sm:text-lg text-slate-700 font-medium leading-relaxed border-l-4 border-brand-orange pl-4 italic bg-slate-50 p-4 rounded-r-xl">
            {post.excerpt}
          </p>

          {/* Full Markdown/Text Content */}
          <div className="prose prose-slate max-w-none text-slate-800 leading-relaxed text-sm sm:text-base space-y-4 whitespace-pre-line">
            {post.content}
          </div>

          {/* Tags & Share */}
          <div className="pt-8 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
              <Tag className="w-3.5 h-3.5 text-brand-orange" />
              <span>Tags:</span>
              {post.tags.split(',').map((t, i) => (
                <span key={i} className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold text-[11px]">
                  {t.trim()}
                </span>
              ))}
            </div>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(`${post.title} - Read on Horizon Voyages: https://horizonvoyages.com/blog/${post.slug}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Share on WhatsApp</span>
            </a>
          </div>
        </div>

        {/* Related Posts */}
        {relatedPosts.length > 0 && (
          <div className="mt-12 space-y-4">
            <h3 className="text-xl font-extrabold text-brand-navy">
              More Travel Insights
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              {relatedPosts.map((r) => (
                <Link
                  key={r.id}
                  href={`/blog/${r.slug}`}
                  className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-brand-orange shadow-sm transition-all group"
                >
                  <span className="text-[10px] font-bold text-brand-teal uppercase">{r.category}</span>
                  <h4 className="font-bold text-slate-900 text-sm mt-1 group-hover:text-brand-orange line-clamp-2">
                    {r.title}
                  </h4>
                  <span className="text-xs text-slate-400 mt-2 block">{r.readTime}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
