export interface CrmAttribution {
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  utmTerm?: string;
  utmContent?: string;
  fbclid?: string;
  gclid?: string;
  ttclid?: string;
  landingPage?: string;
  referrer?: string;
}

export interface CrmLeadPayload {
  fullName: string;
  phone: string;
  email?: string;
  country?: string;
  locale?: string;
  sourcePage?: string;
  doctorSlug?: string;
  preferredDate?: string;
  treatmentInterest?: string;
  message?: string;
  tracking?: CrmAttribution;
}

export interface CrmForwardResult {
  status: 'synced' | 'error' | 'skipped';
  httpStatus: number;
  detail: string;
}

/**
 * Converts a Saatçi CRM public form share URL (`/f/{token}`) or API URL
 * (`/api/public/forms/{token}`) into the POST submission endpoint.
 */
export function resolveCrmSubmitEndpoint(rawUrl: string): string | null {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const shareMatch = parsed.pathname.match(/^\/f\/([A-Za-z0-9_-]+)\/?$/);
    if (shareMatch) {
      return `${parsed.origin}/api/public/forms/${shareMatch[1]}`;
    }
    const apiMatch = parsed.pathname.match(/^\/api\/public\/forms\/([A-Za-z0-9_-]+)\/?$/);
    if (apiMatch) {
      return `${parsed.origin}/api/public/forms/${apiMatch[1]}`;
    }
    return null;
  } catch {
    return null;
  }
}

export async function forwardLeadToCrm(
  crmFormUrl: string,
  lead: CrmLeadPayload
): Promise<CrmForwardResult> {
  if (!crmFormUrl || !crmFormUrl.trim()) {
    return { status: 'skipped', httpStatus: 0, detail: 'CRM form URL tanımlanmamış' };
  }

  const endpoint = resolveCrmSubmitEndpoint(crmFormUrl);
  if (!endpoint) {
    return {
      status: 'error',
      httpStatus: 0,
      detail: 'Geçersiz CRM form URL biçimi (https://.../f/TOKEN bekleniyor)',
    };
  }

  const metaLines: string[] = [];
  if (lead.locale) metaLines.push(`Dil: ${lead.locale.toUpperCase()}`);
  if (lead.sourcePage) metaLines.push(`Sayfa: ${lead.sourcePage}`);
  if (lead.country) metaLines.push(`Ülke/Şehir: ${lead.country}`);
  if (lead.doctorSlug) metaLines.push(`Tercih Edilen Hekim: ${lead.doctorSlug}`);
  if (lead.preferredDate) metaLines.push(`Tercih Edilen Tarih: ${lead.preferredDate}`);
  if (lead.treatmentInterest) metaLines.push(`İlgilenilen Konu: ${lead.treatmentInterest}`);

  const combinedMessage = [lead.message?.trim() || '', metaLines.length > 0 ? `[Web Site Bilgileri]\n${metaLines.join('\n')}` : '']
    .filter(Boolean)
    .join('\n\n');

  const t = lead.tracking || {};
  const payload = {
    name: lead.fullName.trim(),
    phone: lead.phone.trim(),
    email: lead.email?.trim() || '',
    message: combinedMessage,
    _hp: '',
    utmSource: t.utmSource || undefined,
    utmMedium: t.utmMedium || undefined,
    utmCampaign: t.utmCampaign || undefined,
    utmTerm: t.utmTerm || undefined,
    utmContent: t.utmContent || undefined,
    fbclid: t.fbclid || undefined,
    gclid: t.gclid || undefined,
    ttclid: t.ttclid || undefined,
    landingPage: t.landingPage || undefined,
    referrer: t.referrer || undefined,
  };

  try {
    const resp = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(12000),
    });
    const text = await resp.text();
    if (!resp.ok) {
      return {
        status: 'error',
        httpStatus: resp.status,
        detail: text.slice(0, 400) || `HTTP ${resp.status}`,
      };
    }
    return {
      status: 'synced',
      httpStatus: resp.status,
      detail: text.slice(0, 400) || 'OK',
    };
  } catch (err) {
    return {
      status: 'error',
      httpStatus: 0,
      detail: err instanceof Error ? err.message : String(err),
    };
  }
}
