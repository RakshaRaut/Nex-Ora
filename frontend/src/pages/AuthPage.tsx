import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  Boxes,
  Check,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  UserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/stores/useAppStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { normalizeApiError, USE_DEMO_AUTH } from '@/lib/api';
import { Logo, LogoMark } from '@/components/common';
import { Button, Field, IconButton, Input } from '@/components/ui/primitives';

const HIGHLIGHTS = [
  { icon: Sparkles, title: 'Nexora Copilot', text: 'Ask questions across every module and approve actions in one place.' },
  { icon: Boxes, title: 'Connected operations', text: 'Sales, inventory, procurement, production and finance share one source of truth.' },
  { icon: BarChart3, title: 'Live business clarity', text: 'Real-time dashboards, reports and alerts that surface what needs attention.' },
];

const METRICS = [
  { value: '98%', label: 'On-time dispatch' },
  { value: '11', label: 'Connected modules' },
  { value: '31.4h', label: 'Saved this month' },
];

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const navigate = useNavigate();
  const location = useLocation();
  const theme = useAppStore((s) => s.theme);
  const toggleTheme = useAppStore((s) => s.toggleTheme);
  const login = useAuthStore((s) => s.login);
  const signIn = useAuthStore((s) => s.signIn);
  const register = useAuthStore((s) => s.register);

  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState(mode === 'login' && USE_DEMO_AUTH ? 'aanya@northstar.demo' : '');
  const [password, setPassword] = useState(mode === 'login' && USE_DEMO_AUTH ? 'nexora-demo' : '');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isRegister = mode === 'register';
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (isRegister && password.trim().length < 12) {
      setError('Your password must have at least 12 characters.');
      return;
    }
    if (!isRegister && !password) {
      setError('Enter your password.');
      return;
    }
    if (isRegister && name.trim().length < 2) {
      setError('Enter your full name.');
      return;
    }
    if (isRegister && company.trim().length < 2) {
      setError('Enter your organization name.');
      return;
    }
    setLoading(true);
    try {
      if (USE_DEMO_AUTH) {
        await new Promise((resolve) => window.setTimeout(resolve, 350));
        login(cleanEmail, isRegister ? name.trim() : undefined);
      } else if (isRegister) {
        await register({
          name: name.trim(),
          email: cleanEmail,
          password,
          organizationName: company.trim(),
        });
      } else {
        await signIn(cleanEmail, password);
      }

      toast.success(isRegister ? 'Workspace created' : 'Welcome back', {
        description: USE_DEMO_AUTH
          ? isRegister
            ? `${company.trim()} is ready in the demo workspace.`
            : 'Signed in to the demo workspace. No real credentials are stored.'
          : isRegister
            ? `${company.trim()} is ready.`
            : 'You are signed in.',
      });
      navigate(from, { replace: true });
    } catch (requestError) {
      setError(normalizeApiError(requestError).message);
    } finally {
      setLoading(false);
    }
  };

  const useDemo = () => {
    setEmail('aanya@northstar.demo');
    setPassword('nexora-demo');
    setName('Aanya Kapoor');
    setCompany('Northstar Industries');
    setError(null);
  };

  return (
    <div className="grid min-h-dvh bg-canvas text-ink lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-nav text-white lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14">
        <div className="ink-grid pointer-events-none absolute inset-0 opacity-70" aria-hidden="true" />
        <div className="pointer-events-none absolute -left-24 top-1/4 h-[440px] w-[440px] rounded-full bg-accent/30 blur-[110px]" aria-hidden="true" />
        <div className="pointer-events-none absolute -right-20 -top-24 h-[360px] w-[360px] rounded-full bg-lime/15 blur-[100px]" aria-hidden="true" />
        <div className="ink-noise pointer-events-none absolute inset-0 opacity-[0.04]" aria-hidden="true" />

        <div className="relative">
          <Logo />
        </div>

        <div className="relative max-w-lg">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.14em] text-lime">
            <span className="h-1.5 w-1.5 rounded-full bg-lime animate-pulse-soft" /> Intelligent business · Connected operations
          </p>
          <h1 className="text-balance text-[42px] font-semibold leading-[1.02] tracking-[-0.055em] xl:text-[54px]">
            Run every part of your business in one calm, intelligent place.
          </h1>
          <p className="mt-5 max-w-md text-[14.5px] leading-relaxed text-nav-muted">
            Nexora joins people, inventory, orders, production and finance with an AI copilot that explains what changed and prepares the next move.
          </p>

          <ul className="mt-9 space-y-4">
            {HIGHLIGHTS.map((item, index) => {
              const Icon = item.icon;
              return (
                <motion.li
                  key={item.title}
                  initial={{ opacity: 0, x: -14 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.12 + index * 0.09, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="flex items-start gap-3.5"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white/[0.06] text-lime">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-[13.5px] font-semibold">{item.title}</span>
                    <span className="mt-0.5 block text-[12.5px] leading-relaxed text-nav-muted">{item.text}</span>
                  </span>
                </motion.li>
              );
            })}
          </ul>
        </div>

        <div className="relative grid max-w-md grid-cols-3 gap-3">
          {METRICS.map((metric) => (
            <div key={metric.label} className="rounded-2xl border border-white/[0.08] bg-white/[0.04] px-4 py-3.5 backdrop-blur">
              <p className="num text-[22px] font-semibold leading-none text-white">{metric.value}</p>
              <p className="mt-2 font-mono text-[9px] uppercase tracking-[0.1em] text-nav-muted">{metric.label}</p>
            </div>
          ))}
        </div>
      </aside>

      {/* Form panel */}
      <main className="relative flex min-h-dvh flex-col px-5 py-6 sm:px-10 lg:px-12">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:hidden" aria-label="Nexora home">
            <span className="flex items-center gap-2.5">
              <LogoMark size={32} />
              <span className="text-[19px] font-semibold tracking-[-0.05em] text-ink">Nexora</span>
            </span>
          </Link>
          <span className="hidden lg:block" />
          <IconButton label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'} variant="secondary" onClick={toggleTheme}>
            {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
          </IconButton>
        </div>

        <div className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10">
          <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
            <p className="eyebrow mb-2.5">{isRegister ? 'Start your workspace' : 'Welcome back'}</p>
            <h2 className="text-[30px] font-semibold leading-[1.08] tracking-[-0.045em] text-ink">
              {isRegister ? 'Create your Nexora account.' : 'Sign in to Nexora.'}
            </h2>
            <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">
              {isRegister
                ? 'Set up your organization and invite your team in minutes.'
                : USE_DEMO_AUTH
                  ? 'Use the demo credentials to explore the workspace.'
                  : 'Sign in with your organization account.'}
            </p>

            <form onSubmit={submit} className="mt-7 space-y-4" noValidate>
              {isRegister ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Full name" htmlFor="name" required>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
                      <Input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Aanya Kapoor" autoComplete="name" className="pl-10" />
                    </div>
                  </Field>
                  <Field label="Organization" htmlFor="company" required>
                    <Input id="company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Northstar Industries" autoComplete="organization" />
                  </Field>
                </div>
              ) : null}

              <Field label="Work email" htmlFor="email" required>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    autoComplete="email"
                    className="pl-10"
                  />
                </div>
              </Field>

              <Field label="Password" htmlFor="password" required hint={isRegister ? 'At least 12 characters.' : undefined}>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" aria-hidden="true" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete={isRegister ? 'new-password' : 'current-password'}
                    className="pl-10 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-muted transition-colors hover:bg-surface-3 hover:text-ink"
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </Field>

              {!isRegister ? (
                <div className="flex items-center justify-between gap-3 pt-0.5">
                  <label className="flex cursor-pointer items-center gap-2 text-[12.5px] text-ink-2">
                    <input
                      type="checkbox"
                      checked={remember}
                      onChange={(e) => setRemember(e.target.checked)}
                      className="h-4 w-4 accent-[var(--accent)]"
                    />
                    Keep me signed in
                  </label>
                  <button
                    type="button"
                    onClick={() => toast.info('Password reset is not available yet. Contact your organization administrator.')}
                    className="text-[12.5px] font-medium text-accent hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
              ) : null}

              {error ? (
                <p role="alert" className="rounded-xl border border-danger/20 bg-danger-bg px-3.5 py-2.5 text-[12.5px] font-medium text-danger">
                  {error}
                </p>
              ) : null}

              <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full justify-center">
                {isRegister ? 'Create workspace' : 'Sign in'}
                {!loading ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
              </Button>
            </form>

            {!isRegister && USE_DEMO_AUTH ? (
              <button
                type="button"
                onClick={useDemo}
                className="mt-3 flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-line-strong bg-surface-2/60 px-3.5 py-3 text-left transition-colors hover:border-accent/40 hover:bg-accent-soft/50"
              >
                <span className="flex items-center gap-2.5">
                  <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-nav text-lime">
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-[12.5px] font-medium text-ink">Use demo credentials</span>
                    <span className="block font-mono text-[10px] text-muted">aanya@northstar.demo · Organization Admin</span>
                  </span>
                </span>
                <span className="font-mono text-[9.5px] uppercase tracking-wider text-accent">Fill</span>
              </button>
            ) : null}

            <p className="mt-6 text-center text-[12.5px] text-muted">
              {isRegister ? 'Already have an account? ' : 'New to Nexora? '}
              <Link to={isRegister ? '/login' : '/register'} className="font-medium text-accent hover:underline">
                {isRegister ? 'Sign in' : 'Create an account'}
              </Link>
            </p>

            <div className="mt-8 flex items-start gap-2.5 rounded-2xl border border-line bg-surface-2/60 p-3.5">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
              <p className="text-[11.5px] leading-relaxed text-muted">
                {USE_DEMO_AUTH
                  ? 'This is a demo. No real password or personal data is stored in the browser.'
                  : 'Passwords are hashed by the API. Refresh tokens use HttpOnly cookies and access tokens are short-lived.'}
              </p>
            </div>
          </motion.div>
        </div>

        <footer className={cn('flex items-center justify-between gap-3 text-[11px] text-faint')}>
          <span>© 2026 Nexora Labs</span>
          <span className="flex items-center gap-1.5 font-mono uppercase tracking-[0.1em]">
            <Check className="h-3 w-3 text-success" aria-hidden="true" /> {USE_DEMO_AUTH ? 'Demo workspace ready' : 'Secure sign in'}
          </span>
        </footer>
      </main>
    </div>
  );
}
