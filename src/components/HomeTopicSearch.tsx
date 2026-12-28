'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, ArrowUpRight } from 'lucide-react';
import type { Locale } from '@/lib/types';

interface TopicLink {
  number: string;
  label: string;
  href: string;
}

export function HomeTopicSearch({
  locale,
  placeholder,
  buttonText,
  topics,
}: {
  locale: Locale;
  placeholder: string;
  buttonText: string;
  topics: TopicLink[];
}) {
  const [query, setQuery] = useState('');
  const router = useRouter();

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    router.push(`/${locale}/blog?q=${encodeURIComponent(q)}`);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {topics.map((t) => (
          <a
            key={t.number}
            href={t.href}
            className="group rounded-xl border border-slate-200 bg-white p-4 hover:border-brand-accent hover:shadow-md transition-all flex flex-col justify-between min-h-[104px]"
          >
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
              <span>{t.number}</span>
              <ArrowUpRight className="w-4 h-4 text-slate-300 group-hover:text-brand-accent transition-colors" />
            </div>
            <div className="text-sm font-semibold text-brand-primary group-hover:text-brand-accent transition-colors leading-snug mt-3">
              {t.label}
            </div>
          </a>
        ))}
      </div>

      <form onSubmit={onSubmit} className="max-w-2xl mx-auto">
        <div className="flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 shadow-sm focus-within:border-brand-accent focus-within:ring-2 focus-within:ring-brand-accent/20">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            className="w-full bg-transparent outline-none text-sm text-slate-800 placeholder:text-slate-400"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-brand-primary hover:bg-brand-accent text-white text-sm font-medium px-5 py-2 transition-colors"
          >
            {buttonText}
          </button>
        </div>
      </form>
    </div>
  );
}
