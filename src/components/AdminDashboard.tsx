'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Globe,
  FileText,
  Sparkles,
  Send,
  Inbox,
  LogOut,
  Plus,
  Trash2,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Upload,
  X,
} from 'lucide-react';

type TabKey = 'overview' | 'domains' | 'content' | 'texts' | 'topics' | 'indexing' | 'leads';

interface TextField {
  key: string;
  default: string;
  value: string;
}

interface SiteItem {
  id: number;
  name: string;
  legal_name: string;
  primary_domain: string;
  is_default: number;
  brand_primary: string;
  brand_accent: string;
  logo_path: string;
  phone_primary: string;
  phone_secondary: string;
  whatsapp_number: string;
  email: string;
  address: string;
  working_hours: string;
  certificate_no: string;
  instagram_url: string;
  maps_url: string;
  seo_settings: Record<string, unknown>;
  aliases: Array<{ id: number; hostname: string }>;
}

interface ContentItem {
  id: number;
  locale: string;
  path: string;
  h1: string;
  seo_title: string;
  meta_description: string;
  geo_summary?: string;
  cover_image?: string;
  cover_alt?: string;
  html_content: string;
  word_count: number;
  seo_score: number;
  in_sitemap: number;
  status?: string;
  published_at?: string;
  is_ai_generated?: number;
  page_type?: string;
}

export function AdminDashboard({ username }: { username: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>('overview');
  const [sites, setSites] = useState<SiteItem[]>([]);
  const [siteId, setSiteId] = useState<number>(1);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; msg: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // Overview state
  const [dashStats, setDashStats] = useState<Record<string, number>>({});
  const [recentRuns, setRecentRuns] = useState<Array<Record<string, unknown>>>([]);
  const [recentIdx, setRecentIdx] = useState<Array<Record<string, unknown>>>([]);

  // Content state
  const [contentKind, setContentKind] = useState<'blog' | 'page'>('blog');
  const [contentLocale, setContentLocale] = useState('');
  const [contentQuery, setContentQuery] = useState('');
  const [contentItems, setContentItems] = useState<ContentItem[]>([]);
  const [contentTotal, setContentTotal] = useState(0);
  const [editing, setEditing] = useState<ContentItem | null>(null);
  const [creatingBlog, setCreatingBlog] = useState(false);

  // Site texts state
  const [textLocale, setTextLocale] = useState('tr');
  const [textGroup, setTextGroup] = useState<'home' | 'ui'>('home');
  const [textFields, setTextFields] = useState<TextField[]>([]);
  const [textEdits, setTextEdits] = useState<Record<string, string>>({});
  const [textFilter, setTextFilter] = useState('');

  // Topics state
  const [topics, setTopics] = useState<Array<Record<string, unknown>>>([]);
  const [newTopicText, setNewTopicText] = useState('');
  const [bulkTopics, setBulkTopics] = useState('');

  // Redirects & indexing state
  const [redirects, setRedirects] = useState<Array<Record<string, unknown>>>([]);
  const [idxLogs, setIdxLogs] = useState<Array<Record<string, unknown>>>([]);
  const [newRedirSrc, setNewRedirSrc] = useState('');
  const [newRedirDst, setNewRedirDst] = useState('');
  const [dispatchUrls, setDispatchUrls] = useState('');

  // Leads state
  const [leads, setLeads] = useState<Array<Record<string, unknown>>>([]);

  // New domain modal
  const [newSiteOpen, setNewSiteOpen] = useState(false);
  const [newSiteName, setNewSiteName] = useState('');
  const [newSiteDomain, setNewSiteDomain] = useState('');
  const [cloneBase, setCloneBase] = useState(true);

  // Domain edit form
  const activeSite = sites.find((s) => s.id === siteId) || sites[0];
  const [siteForm, setSiteForm] = useState<Partial<SiteItem> & { seo?: Record<string, unknown> }>({});
  const [aliasInput, setAliasInput] = useState('');

  const notify = (type: 'ok' | 'err', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), type === 'err' ? 12000 : 5000);
  };

  const loadSites = useCallback(async () => {
    const resp = await fetch('/api/admin/sites');
    if (resp.status === 401) {
      router.push('/admin/login');
      return;
    }
    const data = await resp.json();
    const list = (data.sites || []) as SiteItem[];
    setSites(list);
    if (list.length > 0 && !list.find((s) => s.id === siteId)) {
      setSiteId(list[0].id);
    }
  }, [router, siteId]);

  const loadOverview = useCallback(async () => {
    const resp = await fetch(`/api/admin/dashboard?siteId=${siteId}`);
    if (!resp.ok) return;
    const data = await resp.json();
    setDashStats(data.stats || {});
    setRecentRuns(data.recentRuns || []);
    setRecentIdx(data.recentIndexing || []);
  }, [siteId]);

  const loadContent = useCallback(async () => {
    const qs = new URLSearchParams({
      siteId: String(siteId),
      kind: contentKind,
      limit: '50',
    });
    if (contentLocale) qs.set('locale', contentLocale);
    if (contentQuery.trim()) qs.set('q', contentQuery.trim());
    const resp = await fetch(`/api/admin/content?${qs.toString()}`);
    if (!resp.ok) return;
    const data = await resp.json();
    setContentItems(data.items || []);
    setContentTotal(data.total || 0);
  }, [siteId, contentKind, contentLocale, contentQuery]);

  const loadTexts = useCallback(async () => {
    const resp = await fetch(`/api/admin/texts?siteId=${siteId}&locale=${textLocale}&group=${textGroup}`);
    if (!resp.ok) return;
    const data = await resp.json();
    setTextFields(data.fields || []);
    setTextEdits({});
  }, [siteId, textLocale, textGroup]);

  const saveTexts = async () => {
    if (Object.keys(textEdits).length === 0) return;
    setBusy(true);
    try {
      const resp = await fetch('/api/admin/texts', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site_id: siteId, locale: textLocale, group: textGroup, values: textEdits }),
      });
      if (!resp.ok) throw new Error((await resp.json()).error || 'Hata');
      notify('ok', 'Metinler kaydedildi; site anında güncellendi.');
      await loadTexts();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Kayıt hatası');
    } finally {
      setBusy(false);
    }
  };

  const loadTopics = useCallback(async () => {
    const resp = await fetch(`/api/admin/topics?siteId=${siteId}`);
    if (!resp.ok) return;
    const data = await resp.json();
    setTopics(data.items || []);
  }, [siteId]);

  const loadIndexing = useCallback(async () => {
    const [r1, r2] = await Promise.all([
      fetch(`/api/admin/redirects?siteId=${siteId}`),
      fetch(`/api/admin/indexing?siteId=${siteId}`),
    ]);
    if (r1.ok) setRedirects((await r1.json()).items || []);
    if (r2.ok) setIdxLogs((await r2.json()).items || []);
  }, [siteId]);

  const loadLeads = useCallback(async () => {
    const resp = await fetch(`/api/admin/leads?siteId=${siteId}`);
    if (!resp.ok) return;
    setLeads((await resp.json()).items || []);
  }, [siteId]);

  useEffect(() => {
    void loadSites();
  }, [loadSites]);

  useEffect(() => {
    if (activeSite) {
      setSiteForm({ ...activeSite, seo: { ...(activeSite.seo_settings || {}) } });
    }
  }, [activeSite]);

  useEffect(() => {
    if (tab === 'overview') void loadOverview();
    if (tab === 'content') void loadContent();
    if (tab === 'texts') void loadTexts();
    if (tab === 'topics') void loadTopics();
    if (tab === 'indexing') void loadIndexing();
    if (tab === 'leads') void loadLeads();
  }, [tab, siteId, loadOverview, loadContent, loadTexts, loadTopics, loadIndexing, loadLeads]);

  const logout = async () => {
    await fetch('/api/admin/auth/logout', { method: 'POST' });
    router.push('/admin/login');
  };

  const handleSaveSite = async () => {
    if (!activeSite) return;
    setBusy(true);
    try {
      const resp = await fetch('/api/admin/sites', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: activeSite.id,
          name: siteForm.name,
          legal_name: siteForm.legal_name,
          primary_domain: siteForm.primary_domain,
          brand_primary: siteForm.brand_primary,
          brand_accent: siteForm.brand_accent,
          phone_primary: siteForm.phone_primary,
          phone_secondary: siteForm.phone_secondary,
          whatsapp_number: siteForm.whatsapp_number,
          email: siteForm.email,
          address: siteForm.address,
          working_hours: siteForm.working_hours,
          certificate_no: siteForm.certificate_no,
          seo_settings: siteForm.seo,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error);
      await loadSites();
      notify('ok', 'Domain ve SEO/AI ayarları kaydedildi.');
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Kayıt hatası');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateSite = async () => {
    setBusy(true);
    try {
      const resp = await fetch('/api/admin/sites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newSiteName,
          primary_domain: newSiteDomain,
          clone_from_site_id: cloneBase ? activeSite?.id || 1 : 0,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error);
      setNewSiteOpen(false);
      setNewSiteName('');
      setNewSiteDomain('');
      await loadSites();
      setSiteId(data.id);
      notify('ok', `Yeni domain eklendi: ${data.primary_domain}`);
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Oluşturulamadı');
    } finally {
      setBusy(false);
    }
  };

  const handleAddAlias = async () => {
    if (!activeSite || !aliasInput.trim()) return;
    const resp = await fetch('/api/admin/sites', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: activeSite.id, add_alias: aliasInput.trim() }),
    });
    if (resp.ok) {
      setAliasInput('');
      await loadSites();
      notify('ok', 'Domain alias eklendi.');
    }
  };

  const handleGenerate = async (topicId?: number) => {
    setBusy(true);
    try {
      const resp = await fetch('/api/admin/topics/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site_id: siteId, topic_id: topicId, action: 'generate' }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error);
      notify('ok', `4 dilde yayınlandı ve ${data.indexingCount} indeksleme kanalı tetiklendi!`);
      void loadOverview();
      void loadTopics();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'İçerik üretim hatası');
      void loadTopics();
      void loadOverview();
    } finally {
      setBusy(false);
    }
  };

  const handleDiscoverTopics = async () => {
    setBusy(true);
    try {
      const resp = await fetch('/api/admin/topics/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site_id: siteId, action: 'discover', count: 15 }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error);
      notify('ok', `${data.added} yeni SEO/GEO konusu kuyruğa eklendi.`);
      void loadTopics();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Konu keşif hatası');
    } finally {
      setBusy(false);
    }
  };

  const handleDispatch = async (mode: 'custom' | 'sitemap_sample' | 'recent_blogs') => {
    setBusy(true);
    try {
      const urls =
        mode === 'custom'
          ? dispatchUrls
              .split(/\r?\n/)
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined;
      const resp = await fetch('/api/admin/indexing', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ site_id: siteId, mode, urls }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error);
      notify('ok', `${data.count} URL arama ve AI motorlarına gönderildi.`);
      void loadIndexing();
      void loadOverview();
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Gönderim hatası');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveEdit = async (dispatchAfter = false) => {
    if (!editing) return;
    setBusy(true);
    try {
      const url = '/api/admin/content';
      const method = creatingBlog ? 'POST' : 'PUT';
      const payload = creatingBlog
        ? {
            site_id: siteId,
            locale: editing.locale || 'tr',
            h1: editing.h1,
            seo_title: editing.seo_title,
            meta_description: editing.meta_description,
            geo_summary: editing.geo_summary,
            cover_image: editing.cover_image,
            cover_alt: editing.cover_alt,
            html_content: editing.html_content,
            status: editing.status || 'published',
            in_sitemap: editing.in_sitemap ?? 1,
            dispatch: dispatchAfter,
          }
        : {
            kind: contentKind,
            id: editing.id,
            h1: editing.h1,
            seo_title: editing.seo_title,
            meta_description: editing.meta_description,
            geo_summary: editing.geo_summary,
            cover_image: editing.cover_image,
            cover_alt: editing.cover_alt,
            html_content: editing.html_content,
            status: editing.status,
            in_sitemap: editing.in_sitemap,
            dispatch: dispatchAfter,
          };
      const resp = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error);
      setEditing(null);
      setCreatingBlog(false);
      await loadContent();
      notify('ok', `Kaydedildi (SEO/GEO Skoru: ${data.seoScore}/100)`);
    } catch (e) {
      notify('err', e instanceof Error ? e.message : 'Kayıt hatası');
    } finally {
      setBusy(false);
    }
  };

  const handleImageUpload = async (file: File) => {
    const fd = new FormData();
    fd.append('file', file);
    fd.append('siteId', String(siteId));
    const resp = await fetch('/api/admin/upload', { method: 'POST', body: fd });
    const data = await resp.json();
    if (resp.ok && editing) {
      setEditing({ ...editing, cover_image: data.url });
      notify('ok', 'Görsel yüklendi.');
    } else {
      notify('err', data.error || 'Yükleme başarısız.');
    }
  };

  const navItems: Array<{ key: TabKey; label: string; icon: React.ReactNode }> = [
    { key: 'overview', label: 'Genel Bakış', icon: <LayoutDashboard className="w-4 h-4" /> },
    { key: 'domains', label: 'Domain & AI/SEO Ayarları', icon: <Globe className="w-4 h-4" /> },
    { key: 'content', label: 'İçerik & SEO Denetimi', icon: <FileText className="w-4 h-4" /> },
    { key: 'texts', label: 'Ana Sayfa & Site Metinleri', icon: <FileText className="w-4 h-4" /> },
    { key: 'topics', label: 'Günlük AI İçerik Motoru', icon: <Sparkles className="w-4 h-4" /> },
    { key: 'indexing', label: 'Yönlendirme & İndeksleme', icon: <Send className="w-4 h-4" /> },
    { key: 'leads', label: 'Randevu & Form Talepleri', icon: <Inbox className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex bg-slate-100 text-slate-800">
      {/* Sidebar */}
      <aside className="w-64 shrink-0 bg-[#122835] text-white flex flex-col">
        <div className="p-5 border-b border-white/10">
          <div className="text-lg font-bold tracking-tight">Saatçi SEO/GEO</div>
          <div className="text-xs text-teal-300 mt-0.5">Çoklu Domain Kontrol Paneli</div>
        </div>

        {/* Multi-domain selector */}
        <div className="p-4 border-b border-white/10 space-y-2">
          <label className="text-[11px] uppercase tracking-wider text-white/50">Aktif Domain</label>
          <select
            value={siteId}
            onChange={(e) => setSiteId(Number(e.target.value))}
            className="w-full rounded-lg bg-white/10 border border-white/20 px-3 py-2 text-xs text-white outline-none"
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id} className="text-slate-900">
                {s.primary_domain}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setNewSiteOpen(true)}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-teal-600/80 hover:bg-teal-500 text-xs font-medium py-1.5 transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
            Yeni Domain Ekle
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`w-full flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors text-start ${
                tab === item.key ? 'bg-teal-600 text-white' : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 flex items-center justify-between text-xs text-white/70">
          <span>{username}</span>
          <button onClick={logout} className="inline-flex items-center gap-1 hover:text-white">
            <LogOut className="w-3.5 h-3.5" />
            Çıkış
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-6 lg:p-8 overflow-auto">
        {toast && (
          <div
            className={`fixed top-5 end-5 z-50 flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-medium shadow-lg border ${
              toast.type === 'ok'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-red-50 border-red-200 text-red-800'
            }`}
          >
            {toast.type === 'ok' ? <CheckCircle2 className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
            <span>{toast.msg}</span>
          </div>
        )}

        {/* Quick top links */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">
              {activeSite?.name || 'Yükleniyor...'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">{activeSite?.primary_domain}</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            <a href="/tr" target="_blank" className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-3 py-1.5 hover:border-teal-500">
              Site (TR) <ExternalLink className="w-3 h-3" />
            </a>
            <a href="/sitemap.xml" target="_blank" className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-3 py-1.5 hover:border-teal-500">
              sitemap.xml <ExternalLink className="w-3 h-3" />
            </a>
            <a href="/llms.txt" target="_blank" className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-3 py-1.5 hover:border-teal-500">
              llms.txt <ExternalLink className="w-3 h-3" />
            </a>
            <a href="/llms-full.txt" target="_blank" className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-3 py-1.5 hover:border-teal-500">
              llms-full.txt <ExternalLink className="w-3 h-3" />
            </a>
            <a href="/api/geo/entity" target="_blank" className="inline-flex items-center gap-1 rounded-lg bg-white border border-slate-200 px-3 py-1.5 hover:border-teal-500">
              GEO JSON <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* OVERVIEW TAB */}
        {tab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Toplam Sayfa', val: dashStats.pages ?? 0 },
                { label: 'Yayınlı Blog', val: dashStats.blogs ?? 0 },
                { label: 'Ort. SEO/GEO Skoru', val: `${dashStats.avgSeoScore ?? 0}/100` },
                { label: 'Bekleyen AI Konusu', val: dashStats.pendingTopics ?? 0 },
                { label: 'Yeni Form Talebi', val: dashStats.newLeads ?? 0 },
                { label: 'Toplam Talep', val: dashStats.totalLeads ?? 0 },
                { label: 'AI Üretilen Yazı', val: dashStats.aiBlogs ?? 0 },
                { label: 'İndeksleme Bildirimi', val: dashStats.indexingEvents ?? 0 },
              ].map((c) => (
                <div key={c.label} className="rounded-2xl bg-white border border-slate-200 p-5 shadow-sm">
                  <div className="text-xs font-medium text-slate-500">{c.label}</div>
                  <div className="text-2xl font-bold text-[#1B3A4B] mt-1">{c.val}</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                disabled={busy}
                onClick={() => void handleGenerate()}
                className="inline-flex items-center gap-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-5 py-2.5 disabled:opacity-60"
              >
                <Sparkles className="w-4 h-4" />
                Bugünkü AI İçeriğini Şimdi Üret & Yayınla (4 Dil)
              </button>
              <button
                disabled={busy}
                onClick={() => void handleDispatch('sitemap_sample')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#1B3A4B] hover:bg-slate-800 text-white text-sm font-semibold px-5 py-2.5 disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                IndexNow / WebSub / GEO Ping Gönder
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-white border border-slate-200 p-5">
                <h2 className="font-bold text-slate-900 mb-3">Son Otomatik Görevler (Cron)</h2>
                {recentRuns.length === 0 ? (
                  <p className="text-sm text-slate-400">Henüz çalışma kaydı yok.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {recentRuns.map((r, i) => (
                      <li key={i} className="py-2.5 flex items-start justify-between gap-2">
                        <div>
                          <div className="font-medium text-slate-800">{String(r.job_type)} · {String(r.status)}</div>
                          <div className="text-xs text-slate-500">{String(r.summary)}</div>
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0">{String(r.started_at).slice(0, 16)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5">
                <h2 className="font-bold text-slate-900 mb-3">Son Arama / AI İndeksleme Bildirimleri</h2>
                {recentIdx.length === 0 ? (
                  <p className="text-sm text-slate-400">Henüz gönderim yapılmadı.</p>
                ) : (
                  <ul className="divide-y divide-slate-100 text-sm">
                    {recentIdx.map((r, i) => (
                      <li key={i} className="py-2.5 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-medium text-slate-800">
                            {String(r.channel)} · <span className={r.status === 'success' ? 'text-emerald-600' : r.status === 'error' ? 'text-red-600' : 'text-amber-600'}>{String(r.status)}</span>
                          </div>
                          <div className="text-xs text-slate-500 truncate">{String(r.url)}</div>
                        </div>
                        <span className="text-[11px] text-slate-400 shrink-0">HTTP {String(r.http_status)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        )}

        {/* DOMAINS & SETTINGS TAB */}
        {tab === 'domains' && activeSite && (
          <div className="rounded-2xl bg-white border border-slate-200 p-6 space-y-6 max-w-4xl">
            <h2 className="text-lg font-bold text-slate-900">Domain Kimliği & İletişim</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Marka Adı</label>
                <input value={siteForm.name || ''} onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Ana Domain (Host)</label>
                <input value={siteForm.primary_domain || ''} onChange={(e) => setSiteForm({ ...siteForm, primary_domain: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Telefon 1</label>
                <input value={siteForm.phone_primary || ''} onChange={(e) => setSiteForm({ ...siteForm, phone_primary: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">E-posta</label>
                <input value={siteForm.email || ''} onChange={(e) => setSiteForm({ ...siteForm, email: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div className="md:col-span-2">
                <label className="block font-medium text-slate-700 mb-1">Adres</label>
                <input value={siteForm.address || ''} onChange={(e) => setSiteForm({ ...siteForm, address: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Ana Renk</label>
                <input type="color" value={siteForm.brand_primary || '#1B3A4B'} onChange={(e) => setSiteForm({ ...siteForm, brand_primary: e.target.value })} className="h-10 w-24 rounded border border-slate-300" />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Vurgu Rengi</label>
                <input type="color" value={siteForm.brand_accent || '#0D9488'} onChange={(e) => setSiteForm({ ...siteForm, brand_accent: e.target.value })} className="h-10 w-24 rounded border border-slate-300" />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 space-y-3">
              <h3 className="font-bold text-slate-900">Domain Aliasları (Yönlendirilen Ek Domainler)</h3>
              <div className="flex flex-wrap gap-2">
                {activeSite.aliases.map((a) => (
                  <span key={a.id} className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs">
                    {a.hostname}
                    <button
                      onClick={async () => {
                        await fetch('/api/admin/sites', {
                          method: 'PUT',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ id: activeSite.id, remove_alias_id: a.id }),
                        });
                        await loadSites();
                      }}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2 max-w-md">
                <input
                  value={aliasInput}
                  onChange={(e) => setAliasInput(e.target.value)}
                  placeholder="ornek-alias.com"
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <button onClick={() => void handleAddAlias()} className="rounded-xl bg-slate-800 text-white text-sm px-4 py-2">
                  Ekle
                </button>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 space-y-4">
              <h3 className="font-bold text-slate-900">Günlük AI İçerik Üretici (SEO / GEO Motoru)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">AI Sağlayıcı</label>
                  <select
                    value={String(siteForm.seo?.aiProvider || 'gemini')}
                    onChange={(e) => setSiteForm({ ...siteForm, seo: { ...siteForm.seo, aiProvider: e.target.value } })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  >
                    <option value="gemini">Google Gemini API</option>
                    <option value="openai">OpenAI API</option>
                    <option value="custom">Özel OpenAI-Uyumlu Uç Nokta</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Model</label>
                  <input
                    list="ai-model-suggestions"
                    value={String(siteForm.seo?.aiModel || 'gemini-3.5-flash-lite')}
                    onChange={(e) => setSiteForm({ ...siteForm, seo: { ...siteForm.seo, aiModel: e.target.value } })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                  <datalist id="ai-model-suggestions">
                    <option value="gemini-3.5-flash-lite" />
                    <option value="gemini-flash-lite-latest" />
                    <option value="gemini-3.1-flash-lite" />
                    <option value="gemini-3.8-flash" />
                    <option value="gpt-4o-mini" />
                  </datalist>
                </div>
                <div className="md:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">AI API Anahtarı</label>
                  <input
                    type="password"
                    value={String(siteForm.seo?.aiApiKey || '')}
                    onChange={(e) => setSiteForm({ ...siteForm, seo: { ...siteForm.seo, aiApiKey: e.target.value } })}
                    placeholder="AIza... veya sk-..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Günlük Yayın Saati (Europe/Istanbul)</label>
                  <input
                    type="number"
                    min={0}
                    max={23}
                    value={Number(siteForm.seo?.publishHour ?? 9)}
                    onChange={(e) => setSiteForm({ ...siteForm, seo: { ...siteForm.seo, publishHour: Number(e.target.value) } })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div className="flex flex-col justify-end gap-2">
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={Boolean(siteForm.seo?.dailyPublishEnabled)}
                      onChange={(e) => setSiteForm({ ...siteForm, seo: { ...siteForm.seo, dailyPublishEnabled: e.target.checked } })}
                    />
                    Günlük otomatik içerik üretimi aktif
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={siteForm.seo?.autoPublish !== false}
                      onChange={(e) => setSiteForm({ ...siteForm, seo: { ...siteForm.seo, autoPublish: e.target.checked } })}
                    />
                    Üretilince doğrudan yayınla ve indeksle
                  </label>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 space-y-4">
              <h3 className="font-bold text-slate-900">Arama Motoru & AI İndeksleme Ayarları</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">IndexNow Anahtarı (Bing / ChatGPT / Yandex)</label>
                  <input
                    value={String(siteForm.seo?.indexnowKey || '')}
                    onChange={(e) => setSiteForm({ ...siteForm, seo: { ...siteForm.seo, indexnowKey: e.target.value } })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Bildirim Webhook URL (n8n / Slack / Telegram)</label>
                  <input
                    value={String(siteForm.seo?.webhookUrl || '')}
                    onChange={(e) => setSiteForm({ ...siteForm, seo: { ...siteForm.seo, webhookUrl: e.target.value } })}
                    placeholder="https://..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2"
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="block font-medium text-slate-700 mb-1">Google Indexing API Service Account JSON</label>
                  <textarea
                    rows={4}
                    value={String(siteForm.seo?.googleIndexingSaJson || '')}
                    onChange={(e) => setSiteForm({ ...siteForm, seo: { ...siteForm.seo, googleIndexingSaJson: e.target.value } })}
                    placeholder='{"type":"service_account","client_email":"...","private_key":"..."}'
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 space-y-4">
              <h3 className="font-bold text-slate-900">Saatçi CRM Form Entegrasyonu</h3>
              <p className="text-xs text-slate-500">
                Web sitesindeki tüm iletişim ve randevu formları önce yerel veritabanına yedeklenir, ardından bu CRM formuna otomatik gönderilir. Hem paylaşım linki (<code>/f/TOKEN</code>) hem de API adresi kabul edilir. Boş bırakırsanız gönderim devre dışı kalır.
              </p>
              <div className="text-sm">
                <label className="block font-medium text-slate-700 mb-1">Saatçi CRM Form Bağlantısı (URL)</label>
                <input
                  value={String(siteForm.seo?.crmFormUrl ?? '')}
                  onChange={(e) => setSiteForm({ ...siteForm, seo: { ...siteForm.seo, crmFormUrl: e.target.value.trim() } })}
                  placeholder="https://saatci.asb.web.tr/f/k55uggEja8pRREPYBGe1cjpV"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
                />
              </div>
            </div>

            <div className="border-t border-slate-200 pt-5 space-y-4">
              <h3 className="font-bold text-slate-900">Doğrulama & Analitik (Search Console, Analytics, Ads, Bing)</h3>
              <p className="text-xs text-slate-500">
                Her domain için ayrı kaydedilir. Kaydettikten sonra ilgili panelde &quot;Doğrula&quot; butonuna basın. Alanlar boşsa hiçbir kod eklenmez.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {([
                  ['googleSiteVerification', 'Search Console: HTML etiketi (content değeri)', 'abcDEF123...'],
                  ['googleVerificationFile', 'Search Console: HTML dosyası adı', 'google1234abcd.html'],
                  ['bingVerification', 'Bing Webmaster (msvalidate.01)', 'ABC123...'],
                  ['yandexVerification', 'Yandex Webmaster', '...'],
                  ['ga4Id', 'Google Analytics 4 Ölçüm Kimliği', 'G-XXXXXXXXXX'],
                  ['adsId', 'Google Ads Etiket Kimliği (AW-)', 'AW-123456789'],
                  ['gtmId', 'Google Tag Manager (opsiyonel)', 'GTM-XXXXXXX'],
                ] as Array<[string, string, string]>).map(([key, label, ph]) => (
                  <div key={key}>
                    <label className="block font-medium text-slate-700 mb-1">{label}</label>
                    <input
                      value={String(siteForm.seo?.[key] || '')}
                      onChange={(e) => setSiteForm({ ...siteForm, seo: { ...siteForm.seo, [key]: e.target.value.trim() } })}
                      placeholder={ph}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs"
                    />
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-500">
                Search Console için ayrıca DNS TXT yöntemi de kullanılabilir (domain mülkü); bu yöntem DNS panelinizden yapılır, sunucu ayarı gerektirmez. Analytics ve Ads için aynı <code>gtag</code> kodu otomatik eklenir; dönüşüm olayları için Ads panelinden etiket oluşturup GTM kullanabilirsiniz.
              </p>
            </div>

            <button
              disabled={busy}
              onClick={() => void handleSaveSite()}
              className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-3 text-sm disabled:opacity-60"
            >
              Ayarları Kaydet
            </button>
          </div>
        )}

        {/* CONTENT & SEO AUDIT TAB */}
        {tab === 'content' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <select value={contentKind} onChange={(e) => setContentKind(e.target.value as 'blog' | 'page')} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                  <option value="blog">Blog Yazıları</option>
                  <option value="page">Sayfa & Tedaviler</option>
                </select>
                <select value={contentLocale} onChange={(e) => setContentLocale(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                  <option value="">Tüm Diller</option>
                  <option value="tr">TR</option>
                  <option value="en">EN</option>
                  <option value="de">DE</option>
                  <option value="ar">AR</option>
                </select>
                <input
                  value={contentQuery}
                  onChange={(e) => setContentQuery(e.target.value)}
                  placeholder="Başlık veya path ara..."
                  className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm w-60"
                />
                <button onClick={() => void loadContent()} className="rounded-xl bg-white border border-slate-300 p-2 hover:border-teal-500">
                  <RefreshCw className="w-4 h-4" />
                </button>
                <span className="text-xs text-slate-500">{contentTotal} kayıt</span>
              </div>

              <button
                onClick={() => {
                  setCreatingBlog(true);
                  setContentKind('blog');
                  setEditing({
                    id: 0,
                    locale: 'tr',
                    path: '',
                    h1: '',
                    seo_title: '',
                    meta_description: '',
                    geo_summary: '',
                    cover_image: '',
                    cover_alt: '',
                    html_content: '<h2>Başlık</h2><p>İçerik...</p>',
                    word_count: 0,
                    seo_score: 0,
                    in_sitemap: 1,
                    status: 'published',
                  });
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 text-white text-sm font-semibold px-4 py-2 hover:bg-teal-700"
              >
                <Plus className="w-4 h-4" />
                Yeni Blog Ekle
              </button>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 text-start">Dil</th>
                    <th className="px-4 py-3 text-start">Başlık / URL</th>
                    <th className="px-4 py-3 text-start">Kelime</th>
                    <th className="px-4 py-3 text-start">SEO/GEO</th>
                    <th className="px-4 py-3 text-end">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {contentItems.map((it) => (
                    <tr key={it.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono uppercase text-xs font-semibold">{it.locale}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-800">{it.h1}</div>
                        <div className="text-xs text-slate-400">{it.path}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">{it.word_count}</td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                            it.seo_score >= 80
                              ? 'bg-emerald-50 text-emerald-700'
                              : it.seo_score >= 60
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {it.seo_score}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-end space-x-2">
                        <button
                          onClick={() => {
                            setCreatingBlog(false);
                            setEditing(it);
                          }}
                          className="text-teal-700 hover:underline text-xs font-semibold"
                        >
                          Düzenle
                        </button>
                        {contentKind === 'blog' && (
                          <button
                            onClick={async () => {
                              if (!confirm('Bu yazıyı silmek istiyor musunuz?')) return;
                              await fetch(`/api/admin/content?id=${it.id}`, { method: 'DELETE' });
                              void loadContent();
                            }}
                            className="text-red-600 hover:underline text-xs"
                          >
                            Sil
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* SITE TEXTS TAB */}
        {tab === 'texts' && (
          <div className="space-y-4 max-w-5xl">
            <div className="rounded-2xl bg-teal-50 border border-teal-200 p-4 text-xs text-teal-900">
              Ana sayfanın tüm başlık, açıklama ve görsel yolları ile menü/buton/footer metinleri buradan değiştirilir. Boş bırakılan alan varsayılan metne döner. Doktor, tedavi, hakkımızda, iletişim, randevu ve yasal sayfaların içeriği için <b>İçerik &amp; SEO Denetimi</b> sekmesinde &quot;Sayfa &amp; Tedaviler&quot; seçin. Telefon, adres ve çalışma saatleri <b>Domain Ayarları</b> sekmesindedir.
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select value={textGroup} onChange={(e) => setTextGroup(e.target.value as 'home' | 'ui')} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="home">Ana Sayfa Bölümleri</option>
                <option value="ui">Menü, Buton, Form & Footer Metinleri</option>
              </select>
              <select value={textLocale} onChange={(e) => setTextLocale(e.target.value)} className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm">
                <option value="tr">TR</option>
                <option value="en">EN</option>
                <option value="de">DE</option>
                <option value="ar">AR</option>
              </select>
              <input value={textFilter} onChange={(e) => setTextFilter(e.target.value)} placeholder="Alan ara..." className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm w-52" />
              <button disabled={busy || Object.keys(textEdits).length === 0} onClick={() => void saveTexts()} className="rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold px-5 py-2 disabled:opacity-50">
                Kaydet ({Object.keys(textEdits).length})
              </button>
            </div>
            <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100">
              {textFields
                .filter((f) => !textFilter || f.key.toLowerCase().includes(textFilter.toLowerCase()) || f.default.toLowerCase().includes(textFilter.toLowerCase()))
                .map((f) => {
                  const cur = f.key in textEdits ? textEdits[f.key] : f.value;
                  const long = f.default.length > 90;
                  return (
                    <div key={f.key} className="p-3 grid grid-cols-1 md:grid-cols-12 gap-2 items-start text-sm">
                      <div className="md:col-span-3 font-mono text-[11px] text-slate-500 break-all pt-2">{f.key}</div>
                      <div className="md:col-span-9">
                        {long ? (
                          <textarea rows={3} value={cur} placeholder={f.default} onChange={(e) => setTextEdits({ ...textEdits, [f.key]: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
                        ) : (
                          <input value={cur} placeholder={f.default} onChange={(e) => setTextEdits({ ...textEdits, [f.key]: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* TOPICS TAB */}
        {tab === 'topics' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                <h2 className="font-bold text-slate-900">Yeni Konu Ekle (Tekli / Toplu)</h2>
                <input
                  value={newTopicText}
                  onChange={(e) => setNewTopicText(e.target.value)}
                  placeholder="Örn: Zirkonyum kaplama ömrü ve bakım rehberi"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <textarea
                  rows={3}
                  value={bulkTopics}
                  onChange={(e) => setBulkTopics(e.target.value)}
                  placeholder="Toplu ekleme (her satıra 1 konu)..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={async () => {
                      await fetch('/api/admin/topics', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          site_id: siteId,
                          topic_tr: newTopicText || undefined,
                          bulk_text: bulkTopics || undefined,
                        }),
                      });
                      setNewTopicText('');
                      setBulkTopics('');
                      void loadTopics();
                      notify('ok', 'Konular kuyruğa eklendi.');
                    }}
                    className="rounded-xl bg-[#1B3A4B] text-white text-sm font-semibold px-4 py-2"
                  >
                    Kuyruğa Ekle
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => void handleDiscoverTopics()}
                    className="rounded-xl bg-teal-600 text-white text-sm font-semibold px-4 py-2 disabled:opacity-60"
                  >
                    AI ile 15 Yeni Konu Keşfet
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-[#1B3A4B] text-white p-6 flex flex-col justify-between">
                <div className="space-y-2">
                  <h2 className="text-xl font-bold">Otomatik 4 Dilli Yayınlama Motoru</h2>
                  <p className="text-sm text-white/80">
                    Her gün belirlenen saatte sıradaki yüksek öncelikli konuyu alır; TR, EN, DE ve AR dillerinde SEO + GEO uyumlu, tablolu, SSS şemalı ve iç linkli makale üretir, yayınlar ve Google/IndexNow/WebSub/llms.txt kanallarına bildirir.
                  </p>
                </div>
                <button
                  disabled={busy}
                  onClick={() => void handleGenerate()}
                  className="mt-4 inline-flex items-center justify-center gap-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-white font-semibold py-3 disabled:opacity-60"
                >
                  <Sparkles className="w-4 h-4" />
                  Sıradaki Konuyu Şimdi Üret & İndeksle
                </button>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 text-start">Öncelik</th>
                    <th className="px-4 py-3 text-start">Konu</th>
                    <th className="px-4 py-3 text-start">Kategori</th>
                    <th className="px-4 py-3 text-start">Durum</th>
                    <th className="px-4 py-3 text-end">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topics.map((t) => (
                    <tr key={String(t.id)} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono text-xs">{String(t.priority)}</td>
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-800">{String(t.topic_tr)}</div>
                        {Boolean(t.error_message) && <div className="text-xs text-red-600 mt-0.5">{String(t.error_message)}</div>}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">{String(t.category)}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          t.status === 'published' ? 'bg-emerald-50 text-emerald-700'
                          : t.status === 'failed' ? 'bg-red-50 text-red-700'
                          : 'bg-slate-100 text-slate-700'
                        }`}>
                          {String(t.status)}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-end space-x-2">
                        {t.status !== 'published' && (
                          <button disabled={busy} onClick={() => void handleGenerate(Number(t.id))} className="text-teal-700 hover:underline text-xs font-semibold">
                            Üret
                          </button>
                        )}
                        <button
                          onClick={async () => {
                            await fetch(`/api/admin/topics?id=${t.id}`, { method: 'DELETE' });
                            void loadTopics();
                          }}
                          className="text-red-600 hover:underline text-xs"
                        >
                          Sil
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* REDIRECTS & INDEXING TAB */}
        {tab === 'indexing' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                <h2 className="font-bold text-slate-900">Toplu URL İndeksleme (Google / IndexNow / AI)</h2>
                <textarea
                  rows={4}
                  value={dispatchUrls}
                  onChange={(e) => setDispatchUrls(e.target.value)}
                  placeholder="/tr/tedaviler/diş-implantı-tedavisi&#10;https://www.mustafasaatciadsp.com/tr/blog/..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono"
                />
                <div className="flex flex-wrap gap-2">
                  <button disabled={busy} onClick={() => void handleDispatch('custom')} className="rounded-xl bg-teal-600 text-white text-sm font-semibold px-4 py-2">
                    Listeyi Gönder
                  </button>
                  <button disabled={busy} onClick={() => void handleDispatch('recent_blogs')} className="rounded-xl bg-[#1B3A4B] text-white text-sm font-semibold px-4 py-2">
                    Son 20 Yazıyı Gönder
                  </button>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
                <h2 className="font-bold text-slate-900">301 Yönlendirme Ekle</h2>
                <div className="flex gap-2">
                  <input value={newRedirSrc} onChange={(e) => setNewRedirSrc(e.target.value)} placeholder="/eski-url" className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                  <input value={newRedirDst} onChange={(e) => setNewRedirDst(e.target.value)} placeholder="/tr/yeni-url" className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm" />
                  <button
                    onClick={async () => {
                      const resp = await fetch('/api/admin/redirects', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ site_id: siteId, source_path: newRedirSrc, target_path: newRedirDst, status_code: 301 }),
                      });
                      if (resp.ok) {
                        setNewRedirSrc('');
                        setNewRedirDst('');
                        void loadIndexing();
                        notify('ok', '301 yönlendirme eklendi.');
                      } else {
                        notify('err', (await resp.json()).error || 'Hata');
                      }
                    }}
                    className="rounded-xl bg-[#1B3A4B] text-white text-sm px-4 py-2"
                  >
                    Ekle
                  </button>
                </div>
                <ul className="divide-y divide-slate-100 text-xs max-h-40 overflow-auto">
                  {redirects.map((r) => (
                    <li key={String(r.id)} className="py-2 flex items-center justify-between gap-2">
                      <span className="truncate font-mono">{String(r.source_path)} → {String(r.target_path)} ({String(r.status_code)}, {String(r.hits)} hit)</span>
                      <button
                        onClick={async () => {
                          await fetch(`/api/admin/redirects?id=${r.id}`, { method: 'DELETE' });
                          void loadIndexing();
                        }}
                        className="text-red-500"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                  <tr>
                    <th className="px-4 py-3 text-start">Tarih</th>
                    <th className="px-4 py-3 text-start">Kanal</th>
                    <th className="px-4 py-3 text-start">Durum</th>
                    <th className="px-4 py-3 text-start">URL</th>
                    <th className="px-4 py-3 text-start">Yanıt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {idxLogs.map((l) => (
                    <tr key={String(l.id)}>
                      <td className="px-4 py-2.5 whitespace-nowrap text-slate-400">{String(l.created_at)}</td>
                      <td className="px-4 py-2.5 font-semibold">{String(l.channel)}</td>
                      <td className="px-4 py-2.5">
                        <span className={`rounded-full px-2 py-0.5 font-semibold ${
                          l.status === 'success' ? 'bg-emerald-50 text-emerald-700' : l.status === 'error' ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-700'
                        }`}>
                          {String(l.status)} ({String(l.http_status)})
                        </span>
                      </td>
                      <td className="px-4 py-2.5 max-w-xs truncate font-mono">{String(l.url)}</td>
                      <td className="px-4 py-2.5 max-w-sm truncate text-slate-500">{String(l.response_body)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* LEADS TAB */}
        {tab === 'leads' && (
          <div className="rounded-2xl bg-white border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-500 uppercase">
                <tr>
                  <th className="px-4 py-3 text-start">Tarih</th>
                  <th className="px-4 py-3 text-start">Hasta</th>
                  <th className="px-4 py-3 text-start">İletişim</th>
                  <th className="px-4 py-3 text-start">Konu / Hekim</th>
                  <th className="px-4 py-3 text-start">CRM</th>
                  <th className="px-4 py-3 text-start">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {leads.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-slate-400">Henüz form talebi yok.</td>
                  </tr>
                ) : (
                  leads.map((l) => (
                    <tr key={String(l.id)}>
                      <td className="px-4 py-3 text-xs text-slate-400 whitespace-nowrap">{String(l.created_at).slice(0, 16)}</td>
                      <td className="px-4 py-3">
                        <div className="font-semibold">{String(l.full_name)}</div>
                        <div className="text-xs text-slate-500">{String(l.country)} ({String(l.locale).toUpperCase()})</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>{String(l.phone)}</div>
                        <div className="text-slate-500">{String(l.email)}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div>{String(l.treatment_interest || l.doctor_slug || '—')}</div>
                        <div className="text-slate-500 truncate max-w-xs">{String(l.message)}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {l.crm_status === 'synced' ? (
                          <span className="rounded-full bg-emerald-50 text-emerald-700 px-2.5 py-0.5 font-semibold" title={String(l.crm_response || '')}>
                            CRM ✓
                          </span>
                        ) : l.crm_status === 'error' ? (
                          <span className="rounded-full bg-red-50 text-red-700 px-2.5 py-0.5 font-semibold" title={String(l.crm_response || '')}>
                            CRM Hata
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={String(l.status)}
                          onChange={async (e) => {
                            await fetch('/api/admin/leads', {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ id: l.id, status: e.target.value }),
                            });
                            void loadLeads();
                          }}
                          className="rounded-lg border border-slate-300 px-2 py-1 text-xs"
                        >
                          <option value="new">Yeni</option>
                          <option value="contacted">İletişime Geçildi</option>
                          <option value="booked">Randevu Oluşturuldu</option>
                          <option value="archived">Arşiv</option>
                        </select>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </main>

      {/* Edit/Create Content Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {creatingBlog ? 'Yeni Blog Yazısı' : `Düzenle: ${editing.path}`}
              </h3>
              <button onClick={() => setEditing(null)} className="p-1 text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              {creatingBlog && (
                <div>
                  <label className="block font-medium mb-1">Dil</label>
                  <select value={editing.locale} onChange={(e) => setEditing({ ...editing, locale: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2">
                    <option value="tr">TR</option>
                    <option value="en">EN</option>
                    <option value="de">DE</option>
                    <option value="ar">AR</option>
                  </select>
                </div>
              )}
              <div className="md:col-span-2">
                <label className="block font-medium mb-1">H1 Başlık</label>
                <input value={editing.h1} onChange={(e) => setEditing({ ...editing, h1: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="block font-medium mb-1">SEO Title ({editing.seo_title.length} kar.)</label>
                <input value={editing.seo_title} onChange={(e) => setEditing({ ...editing, seo_title: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="block font-medium mb-1">Kapak Görseli</label>
                <div className="flex gap-2">
                  <input value={editing.cover_image || ''} onChange={(e) => setEditing({ ...editing, cover_image: e.target.value })} className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs" />
                  <label className="cursor-pointer rounded-xl bg-slate-100 hover:bg-slate-200 px-3 py-2 inline-flex items-center">
                    <Upload className="w-4 h-4" />
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && void handleImageUpload(e.target.files[0])} />
                  </label>
                </div>
              </div>
              <div className="md:col-span-2">
                <label className="block font-medium mb-1">Meta Description ({editing.meta_description.length} kar.)</label>
                <textarea rows={2} value={editing.meta_description} onChange={(e) => setEditing({ ...editing, meta_description: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div className="md:col-span-2">
                <label className="block font-medium mb-1">GEO Kısa Yanıt (AI Aramaları için Özet)</label>
                <textarea rows={2} value={editing.geo_summary || ''} onChange={(e) => setEditing({ ...editing, geo_summary: e.target.value })} className="w-full rounded-xl border border-teal-300 bg-teal-50/40 px-3 py-2" />
              </div>
              <div className="md:col-span-2">
                <label className="block font-medium mb-1">HTML İçerik</label>
                <textarea rows={10} value={editing.html_content} onChange={(e) => setEditing({ ...editing, html_content: e.target.value })} className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-xs" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button onClick={() => setEditing(null)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm">İptal</button>
              <button disabled={busy} onClick={() => void handleSaveEdit(false)} className="rounded-xl bg-[#1B3A4B] text-white px-5 py-2 text-sm font-semibold">Kaydet</button>
              <button disabled={busy} onClick={() => void handleSaveEdit(true)} className="rounded-xl bg-teal-600 text-white px-5 py-2 text-sm font-semibold">Kaydet & İndeksle</button>
            </div>
          </div>
        </div>
      )}

      {/* New Domain Modal */}
      {newSiteOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md p-6 space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Yeni Domain Ekle</h3>
            <div className="space-y-3 text-sm">
              <div>
                <label className="block font-medium mb-1">Klinik / Marka Adı</label>
                <input value={newSiteName} onChange={(e) => setNewSiteName(e.target.value)} placeholder="Örn: Kadıköy Dental Studio" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <div>
                <label className="block font-medium mb-1">Primary Domain</label>
                <input value={newSiteDomain} onChange={(e) => setNewSiteDomain(e.target.value)} placeholder="www.yeniklinik.com" className="w-full rounded-xl border border-slate-300 px-3 py-2" />
              </div>
              <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                <input type="checkbox" checked={cloneBase} onChange={(e) => setCloneBase(e.target.checked)} />
                Mevcut sayfa şablonlarını yeni domaine kopyala
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button onClick={() => setNewSiteOpen(false)} className="rounded-xl border border-slate-300 px-4 py-2 text-sm">İptal</button>
              <button disabled={busy} onClick={() => void handleCreateSite()} className="rounded-xl bg-teal-600 text-white px-5 py-2 text-sm font-semibold">Oluştur</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
