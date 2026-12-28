export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#FAF9F6] px-6">
      <div className="max-w-md text-center space-y-4">
        <div className="text-6xl font-bold text-brand-primary">404</div>
        <h1 className="text-2xl font-bold text-slate-900">Sayfa bulunamadı / Page not found</h1>
        <p className="text-slate-600 text-sm">
          Aradığınız adres taşınmış veya kaldırılmış olabilir.
        </p>
        <div className="pt-2 flex justify-center gap-3">
          <a
            href="/tr"
            className="rounded-full bg-brand-primary text-white text-sm font-semibold px-6 py-2.5 hover:bg-brand-accent transition-colors"
          >
            Ana Sayfa (TR)
          </a>
          <a
            href="/en"
            className="rounded-full border border-slate-300 bg-white text-slate-700 text-sm font-semibold px-6 py-2.5 hover:border-brand-accent transition-colors"
          >
            Home (EN)
          </a>
        </div>
      </div>
    </div>
  );
}
