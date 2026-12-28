'use client';

import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import type { FaqItem } from '@/lib/types';

export function FaqAccordion({ items, title }: { items: FaqItem[]; title?: string }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  if (!items || items.length === 0) return null;

  return (
    <section className="mt-12 rounded-2xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm">
      {title && (
        <h2 className="text-2xl font-bold text-brand-primary mb-6">{title}</h2>
      )}
      <div className="divide-y divide-slate-200">
        {items.map((item, i) => {
          const isOpen = openIdx === i;
          return (
            <div key={i} className="py-4 first:pt-0 last:pb-0">
              <button
                type="button"
                onClick={() => setOpenIdx(isOpen ? null : i)}
                className="w-full flex items-center justify-between gap-4 text-start font-semibold text-slate-900 hover:text-brand-accent transition-colors"
                aria-expanded={isOpen}
              >
                <span>{item.question}</span>
                <ChevronDown
                  className={`w-5 h-5 shrink-0 text-brand-accent transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {isOpen && (
                <p className="mt-3 text-slate-600 leading-relaxed text-[15px]">{item.answer}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
