'use client';

export function CookiePrefsButton({ label }: { label: string }) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new CustomEvent('saatci:open-cookie-preferences'))}
      className="hover:text-white underline underline-offset-2 transition-colors"
    >
      {label}
    </button>
  );
}
