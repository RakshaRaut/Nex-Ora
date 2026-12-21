import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BellRing,
  Building2,
  ChevronsUpDown,
  KeyRound,
  Monitor,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common';
import { Button, Segmented } from '@/components/ui/primitives';
import { InfoRow } from '@/components/ui/table';
import { useProfile } from '../hooks/useEmployeeData';
import { useAppStore } from '@/stores/useAppStore';
import { DEFAULT_EMPLOYEE_PERMISSIONS } from '../permissions';
import { PageSkeleton, QueryError } from '../components/shared';
import { employeeErrorMessage } from '../services/errors';

interface NotificationPrefs {
  emailUpdates: boolean;
  leaveDecisions: boolean;
  payrollPublished: boolean;
  taskReminders: boolean;
  announcementDigest: boolean;
}

const DEFAULT_PREFS: NotificationPrefs = {
  emailUpdates: true,
  leaveDecisions: true,
  payrollPublished: true,
  taskReminders: true,
  announcementDigest: false,
};

const PREFS_KEY = 'nexora-employee-notification-prefs';

const PREFS_META: { key: keyof NotificationPrefs; label: string; description: string }[] = [
  { key: 'emailUpdates', label: 'Account and security email', description: 'Important account and security notices.' },
  { key: 'leaveDecisions', label: 'Leave decisions', description: 'When your manager approves, rejects or returns a request.' },
  { key: 'payrollPublished', label: 'Payslip published', description: 'When a new payslip is ready in My Payroll.' },
  { key: 'taskReminders', label: 'Task reminders', description: 'When an assigned task is due soon or overdue.' },
  { key: 'announcementDigest', label: 'Weekly announcement digest', description: 'A weekly summary of company announcements.' },
];

function loadPrefs(): NotificationPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<NotificationPrefs>;
    return { ...DEFAULT_PREFS, ...parsed };
  } catch {
    return DEFAULT_PREFS;
  }
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
        checked ? 'bg-accent' : 'bg-surface-3',
      )}
    >
      <span
        className={cn(
          'inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform',
          checked ? 'translate-x-[22px]' : 'translate-x-0.5',
        )}
        aria-hidden="true"
      />
    </button>
  );
}

export function EmployeeSettingsPage() {
  const navigate = useNavigate();
  const { data: profile, isLoading, isError, error, refetch } = useProfile();
  const theme = useAppStore((state) => state.theme);
  const setTheme = useAppStore((state) => state.setTheme);
  const permissions = DEFAULT_EMPLOYEE_PERMISSIONS;
  const [prefs, setPrefs] = useState<NotificationPrefs>(() => loadPrefs());

  useEffect(() => {
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
    } catch {
      // Storage can be unavailable in private mode. The settings still apply for this session.
    }
  }, [prefs]);

  if (isLoading) return <PageSkeleton cards={3} />;
  if (isError || !profile) {
    return <QueryError message={employeeErrorMessage(error)} onRetry={() => void refetch()} />;
  }

  const updatePref = (key: keyof NotificationPrefs, value: boolean) => {
    setPrefs((current) => ({ ...current, [key]: value }));
    toast.success('Preference saved', { description: PREFS_META.find((item) => item.key === key)?.label });
  };

  const switchWorkspace = () => {
    navigate('/');
    toast.success('Switched to the admin workspace', { description: 'Demo workspace · same organization.' });
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" /> Preferences
          </>
        }
        title="Settings"
        description="Manage your appearance, notification preferences and account details."
      />

      <div className="grid gap-4 xl:grid-cols-2">
        {/* Account */}
        <section className="surface-card p-5 sm:p-6">
          <div className="mb-3 flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-soft text-accent">
              <UserRound className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow">Account</p>
              <h2 className="mt-0.5 text-[15px] font-semibold tracking-[-0.02em] text-ink">Your employee record</h2>
            </div>
          </div>
          <dl>
            <InfoRow label="Name">{profile.name}</InfoRow>
            <InfoRow label="Employee ID">
              <span className="font-mono">{profile.id}</span>
            </InfoRow>
            <InfoRow label="Work email">{profile.workEmail}</InfoRow>
            <InfoRow label="Designation">{profile.designation}</InfoRow>
            <InfoRow label="Department">{profile.department}</InfoRow>
            <InfoRow label="Manager">{profile.manager}</InfoRow>
          </dl>
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
            <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
            Work email, designation and department are managed by HR. Edit your personal contact details on the{' '}
            <button type="button" onClick={() => navigate('/employee/profile')} className="font-medium text-accent hover:underline">
              My Profile
            </button>{' '}
            page.
          </p>
        </section>

        {/* Appearance */}
        <section className="surface-card p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-lime/60 text-lime-ink">
              <Monitor className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow">Appearance</p>
              <h2 className="mt-0.5 text-[15px] font-semibold tracking-[-0.02em] text-ink">Display theme</h2>
            </div>
          </div>
          <p className="text-[12.5px] leading-relaxed text-muted">
            Choose the theme that is easier for you to read. The setting stays on this device.
          </p>
          <div className="mt-4">
            <Segmented
              options={[
                { value: 'light', label: 'Light', icon: <Sun className="h-3.5 w-3.5" aria-hidden="true" /> },
                { value: 'dark', label: 'Dark', icon: <Moon className="h-3.5 w-3.5" aria-hidden="true" /> },
              ]}
              value={theme}
              onChange={(value) => {
                setTheme(value);
                toast.success('Theme updated', { description: value === 'dark' ? 'Dark mode is on.' : 'Light mode is on.' });
              }}
            />
          </div>

          <div className="mt-6 border-t border-line pt-5">
            <div className="mb-3 flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-info-bg text-info">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow">Security</p>
                <h2 className="mt-0.5 text-[15px] font-semibold tracking-[-0.02em] text-ink">Password and sign-in</h2>
              </div>
            </div>
            <p className="text-[12.5px] leading-relaxed text-muted">
              Password changes are handled by the company identity provider. If you cannot sign in or think someone has
              your password, create an IT request from Help and Support.
            </p>
            <Button variant="secondary" className="mt-3" onClick={() => navigate('/employee/support')}>
              Open Help and Support
            </Button>
          </div>
        </section>

        {/* Notifications */}
        <section className="surface-card p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-warning-bg text-warning">
              <BellRing className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow">Notifications</p>
              <h2 className="mt-0.5 text-[15px] font-semibold tracking-[-0.02em] text-ink">What you get told about</h2>
            </div>
          </div>
          <ul className="space-y-3.5">
            {PREFS_META.map((item) => (
              <li key={item.key} className="flex items-start justify-between gap-4 border-b border-line/70 pb-3.5 last:border-0 last:pb-0">
                <div className="min-w-0">
                  <p className="text-[12.5px] font-medium text-ink">{item.label}</p>
                  <p className="mt-0.5 text-[11.5px] leading-relaxed text-muted">{item.description}</p>
                </div>
                <Toggle
                  checked={prefs[item.key]}
                  onChange={(value) => updatePref(item.key, value)}
                  label={item.label}
                />
              </li>
            ))}
          </ul>
          <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
            These preferences control optional emails. In-app notifications still appear in your Notification inbox.
          </p>
        </section>

        {/* Workspace */}
        <section className="surface-card p-5 sm:p-6">
          <div className="mb-4 flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-surface-2 text-ink-2 ring-1 ring-line">
              <Building2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="eyebrow">Workspace</p>
              <h2 className="mt-0.5 text-[15px] font-semibold tracking-[-0.02em] text-ink">Nexora demo workspace</h2>
            </div>
          </div>
          <dl>
            <InfoRow label="Organization">Nexora Demo</InfoRow>
            <InfoRow label="Current workspace">Employee Self-Service</InfoRow>
            <InfoRow label="Access level">Employee</InfoRow>
            <InfoRow label="Payroll access">{permissions.viewPayroll ? 'Allowed' : 'Restricted'}</InfoRow>
          </dl>
          {permissions.switchWorkspace ? (
            <div className="mt-4">
              <Button variant="secondary" onClick={switchWorkspace}>
                <ChevronsUpDown className="h-4 w-4" aria-hidden="true" /> Switch to admin workspace
              </Button>
              <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                Admin modules use the same organization data. Your employee permissions do not change.
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
