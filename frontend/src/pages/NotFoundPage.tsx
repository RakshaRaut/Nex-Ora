import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Compass, LayoutDashboard, Search, Sparkles } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';
import { LogoMark } from '@/components/common';
import { Button } from '@/components/ui/primitives';

const SUGGESTIONS = [
  { label: 'Dashboard', description: 'KPIs, approvals and activity', to: '/', icon: LayoutDashboard },
  { label: 'Inventory', description: 'Products, stock levels and movements', to: '/inventory', icon: Compass },
  { label: 'Reports', description: 'Report packs and exports', to: '/reports', icon: Search },
  { label: 'Nexora AI', description: 'Ask questions and approve actions', to: '/ai', icon: Sparkles },
];

export function NotFoundPage() {
  const location = useLocation();
  const setCommandOpen = useAppStore((s) => s.setCommandOpen);

  return (
    <div className="flex min-h-[70vh] items-center justify-center">
      <div className="surface-card relative w-full max-w-2xl overflow-hidden p-6 sm:p-9">
        <div className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-accent/15 blur-3xl" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          <LogoMark size={38} />
          <span className="rounded-full border border-line bg-surface-2 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
            Error 404
          </span>
        </div>
        <p className="relative mt-6 font-mono text-[11px] uppercase tracking-[0.12em] text-accent">Page not found</p>
        <h1 className="relative mt-2 text-balance text-[28px] font-semibold leading-[1.1] tracking-[-0.045em] text-ink sm:text-[34px]">
          This page took a detour.
        </h1>
        <p className="relative mt-3 max-w-lg text-[13.5px] leading-relaxed text-muted">
          We could not find <code className="rounded bg-surface-3 px-1.5 py-0.5 font-mono text-[12px] text-ink-2">{location.pathname}</code>.
          Check the address, search for a record, or jump back to a familiar place.
        </p>

        <div className="relative mt-6 flex flex-wrap items-center gap-2">
          <Link
            to="/"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-ink px-4 text-[13.5px] font-medium text-canvas transition-opacity hover:opacity-90"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back to dashboard
          </Link>
          <Button variant="secondary" onClick={() => setCommandOpen(true)}>
            <Search className="h-4 w-4" aria-hidden="true" /> Search Nexora
          </Button>
          <Link
            to="/ai"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-line bg-surface px-4 text-[13.5px] font-medium text-ink transition-colors hover:bg-surface-2"
          >
            <Sparkles className="h-4 w-4 text-accent" aria-hidden="true" /> Ask Nexora AI
          </Link>
        </div>

        <div className="relative mt-8 border-t border-line pt-5">
          <p className="eyebrow mb-3">Popular destinations</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {SUGGESTIONS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className="group flex items-center gap-3 rounded-2xl border border-line bg-surface-2/50 p-3.5 transition-colors hover:border-line-strong hover:bg-surface-2"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-ink-2 ring-1 ring-line transition-colors group-hover:bg-accent-soft group-hover:text-accent group-hover:ring-accent/15">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-[12.5px] font-semibold text-ink">{item.label}</span>
                    <span className="block truncate text-[11px] text-muted">{item.description}</span>
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
