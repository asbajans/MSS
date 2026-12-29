'use client';

import { useState } from 'react';
import { CheckCircle2, AlertCircle, Send } from 'lucide-react';
import { readAttribution } from './AttributionTracker';
import type { UiDictionary } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

export function LeadForm({
  locale,
  sourcePage,
  dict,
  doctors,
  showDoctorAndDate = false,
  preselectedDoctor = '',
}: {
  locale: Locale;
  sourcePage: string;
  dict: UiDictionary;
  doctors?: Array<{ slug: string; name: string }>;
  showDoctorAndDate?: boolean;
  preselectedDoctor?: string;
}) {
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [country, setCountry] = useState('');
  const [doctorSlug, setDoctorSlug] = useState(preselectedDoctor);
  const [preferredDate, setPreferredDate] = useState('');
  const [treatmentInterest, setTreatmentInterest] = useState('');
  const [message, setMessage] = useState('');
  const [kvkkAccepted, setKvkkAccepted] = useState(true);
  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errMsg, setErrMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('loading');
    setErrMsg('');
    try {
      const resp = await fetch('/api/leads', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          locale,
          source_page: sourcePage,
          full_name: fullName,
          phone,
          email,
          country,
          doctor_slug: doctorSlug,
          preferred_date: preferredDate,
          treatment_interest: treatmentInterest,
          message,
          kvkk_accepted: kvkkAccepted,
          tracking: readAttribution(),
        }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setStatus('error');
        setErrMsg(data.error || dict.formError);
        return;
      }
      // Fire conversion events if analytics/pixel tags are configured
      if (typeof window !== 'undefined') {
        const w = window as unknown as {
          gtag?: (...args: unknown[]) => void;
          fbq?: (...args: unknown[]) => void;
        };
        w.gtag?.('event', 'generate_lead', { event_category: 'form', page_path: sourcePage });
        w.fbq?.('track', 'Lead');
      }
      setStatus('success');
      setFullName('');
      setPhone('');
      setEmail('');
      setCountry('');
      setPreferredDate('');
      setTreatmentInterest('');
      setMessage('');
    } catch {
      setStatus('error');
      setErrMsg(dict.formError);
    }
  };

  if (status === 'success') {
    return (
      <div className="rounded-2xl border border-teal-200 bg-teal-50 p-8 text-center">
        <CheckCircle2 className="w-12 h-12 text-teal-600 mx-auto mb-3" />
        <p className="text-teal-900 font-semibold text-lg">{dict.formSuccess}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{dict.formName} *</label>
          <input
            required
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{dict.formPhone} *</label>
          <input
            required
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+90 5xx xxx xx xx"
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{dict.formEmail}</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-1">{dict.formCountry}</label>
          <input
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
          />
        </div>
      </div>

      {showDoctorAndDate && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{dict.formDoctor}</label>
            <select
              value={doctorSlug}
              onChange={(e) => setDoctorSlug(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
            >
              <option value="">—</option>
              {(doctors || []).map((d) => (
                <option key={d.slug} value={d.slug}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">{dict.formDate}</label>
            <input
              type="date"
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
            />
          </div>
        </div>
      )}

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">{dict.formTreatment}</label>
        <input
          value={treatmentInterest}
          onChange={(e) => setTreatmentInterest(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-1">{dict.formMessage}</label>
        <textarea
          rows={3}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm outline-none focus:border-brand-accent focus:ring-2 focus:ring-brand-accent/20"
        />
      </div>

      <label className="flex items-start gap-2.5 text-xs text-slate-600 cursor-pointer">
        <input
          type="checkbox"
          required
          checked={kvkkAccepted}
          onChange={(e) => setKvkkAccepted(e.target.checked)}
          className="mt-0.5 rounded border-slate-300 text-brand-accent focus:ring-brand-accent"
        />
        <span>
          <a href={`/${locale}/kvkk`} className="underline text-brand-primary hover:text-brand-accent">
            {dict.formKvkk}
          </a>
        </span>
      </label>

      {status === 'error' && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{errMsg}</span>
        </div>
      )}

      <button
        type="submit"
        disabled={status === 'loading'}
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-brand-primary hover:bg-brand-accent text-white font-semibold py-3.5 px-6 transition-colors disabled:opacity-60"
      >
        <Send className="w-4 h-4" />
        {status === 'loading' ? dict.formSubmitting : dict.formSubmit}
      </button>
    </form>
  );
}
