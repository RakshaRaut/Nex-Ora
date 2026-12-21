import { useState, type FormEvent } from 'react';
import {
  Bell,
  Building2,
  Check,
  Clock3,
  Globe2,
  KeyRound,
  Laptop,
  Lock,
  Mail,
  Moon,
  Palette,
  Plus,
  Save,
  ShieldCheck,
  Smartphone,
  Sun,
  UsersRound,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useQueryParam } from '@/lib/hooks';
import { useAppStore, useCurrentOrg } from '@/stores/useAppStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { AUDIT_TRAIL, ACTIVE_SESSIONS, ROLE_MATRIX, TEAM_MEMBERS } from '@/data/modules';
import { PageHeader } from '@/components/common';
import { Avatar, Badge, Button, Field, Input, Modal, Progress, Select, StatusBadge } from '@/components/ui/primitives';
import { DataTable, ViewTabs } from '@/components/ui/table';
import { Panel } from '@/components/ui/charts';

type SettingsTab = 'profile' | 'organization' | 'team';

const NOTIFICATION_PREFS = [
  { id: 'alerts', label: 'Low stock & reorder alerts', description: 'Notify me when a SKU drops below its reorder level.', default: true },
  { id: 'approvals', label: 'Approval requests', description: 'Purchase requisitions, expenses and leave requests assigned to me.', default: true },
  { id: 'ai', label: 'AI copilot activity', description: 'When the copilot finishes a task or needs my approval.', default: true },
  { id: 'digest', label: 'Weekly executive digest', description: 'A Monday morning summary of KPIs and exceptions.', default: false },
];

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (next: boolean) => void; label: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
      className={cn('relative h-6 w-11 shrink-0 rounded-full transition-colors', checked ? 'bg-accent' : 'bg-surface-3')}
    >
      <span className={cn('absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform', checked ? 'translate-x-[22px]' : 'translate-x-0.5')} />
    </button>
  );
}

export function SettingsPage() {
  const [tabParam, setTab] = useQueryParam('tab', 'profile');
  const tab = (['profile', 'organization', 'team'].includes(tabParam) ? tabParam : 'profile') as SettingsTab;

  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const org = useCurrentOrg();

  const [profile, setProfile] = useState({ name: user.name, email: user.email, title: user.title });
  const [orgForm, setOrgForm] = useState({
    name: org.name,
    industry: org.industry,
    email: 'ops@northstar.demo',
    phone: '+1 415 555 0100',
    address: '500 Market Street, San Francisco, CA',
    taxId: 'US-84-2910445',
    currency: org.currency,
    timezone: 'America/Los_Angeles',
    fiscalYear: 'January',
    dateFormat: 'DD MMM YYYY',
  });
  const [prefs, setPrefs] = useState<Record<string, boolean>>(Object.fromEntries(NOTIFICATION_PREFS.map((p) => [p.id, p.default])));
  const [language, setLanguage] = useState('English (US)');
  const [password, setPassword] = useState({ current: '', next: '', confirm: '' });
  const [team, setTeam] = useState(TEAM_MEMBERS);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invite, setInvite] = useState({ name: '', email: '', role: 'Employee', department: 'Operations' });

  const saveProfile = (event: FormEvent) => {
    event.preventDefault();
    if (!profile.name.trim() || !profile.email.trim()) {
      toast.error('Name and email are required');
      return;
    }
    updateProfile({ name: profile.name.trim(), email: profile.email.trim(), title: profile.title.trim() });
    toast.success('Profile updated', { description: 'Your changes are visible across the workspace.' });
  };

  const changePassword = (event: FormEvent) => {
    event.preventDefault();
    if (!password.current || password.next.length < 8) {
      toast.error('Enter your current password and a new password of at least 8 characters');
      return;
    }
    if (password.next !== password.confirm) {
      toast.error('New passwords do not match');
      return;
    }
    setPassword({ current: '', next: '', confirm: '' });
    toast.success('Password changed', { description: 'Other sessions will be signed out when the backend is connected.' });
  };

  const saveOrg = (event: FormEvent) => {
    event.preventDefault();
    if (!orgForm.name.trim()) {
      toast.error('Organization name is required');
      return;
    }
    toast.success('Organization settings saved', { description: 'Changes apply to new documents and reports.' });
  };

  const sendInvite = (event: FormEvent) => {
    event.preventDefault();
    if (!invite.name.trim() || !invite.email.trim()) {
      toast.error('Name and email are required');
      return;
    }
    setTeam((prev) => [
      ...prev,
      {
        id: `USR-${String(prev.length + 1).padStart(3, '0')}`,
        name: invite.name.trim(),
        email: invite.email.trim(),
        role: invite.role,
        department: invite.department,
        status: 'Active',
        lastActive: 'Invited',
      },
    ]);
    setInviteOpen(false);
    setInvite({ name: '', email: '', role: 'Employee', department: 'Operations' });
    toast.success('Invitation sent', { description: `${invite.name.trim()} can join as ${invite.role}.` });
  };

  const toggleUser = (id: string) => {
    setTeam((prev) => prev.map((member) => (member.id === id ? { ...member, status: member.status === 'Active' ? 'Inactive' : 'Active' } : member)));
    toast.success('User status updated');
  };

  return (
    <div>
      <PageHeader
        eyebrow={
          <>
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Settings · Workspace administration
          </>
        }
        title="Make Nexora fit your company."
        description="Manage your profile, organization details, team members, roles and security preferences."
      />

      <ViewTabs<SettingsTab>
        value={tab}
        onChange={setTab}
        options={[
          { value: 'profile', label: 'My profile' },
          { value: 'organization', label: 'Organization' },
          { value: 'team', label: 'Users & roles', count: team.length },
        ]}
      />

      {tab === 'profile' ? (
        <div className="grid gap-4 xl:grid-cols-12">
          <section className="surface-card relative overflow-hidden xl:col-span-4">
            <div className="h-24 bg-nav">
              <div className="ink-grid h-full w-full opacity-60" aria-hidden="true" />
            </div>
            <div className="px-5 pb-5">
              <div className="-mt-9 flex items-end justify-between">
                <Avatar name={user.name} size="xl" className="ring-4 ring-surface" />
                <Badge tone="accent">{user.role}</Badge>
              </div>
              <h2 className="mt-3 text-[18px] font-semibold tracking-[-0.03em] text-ink">{user.name}</h2>
              <p className="text-[12.5px] text-muted">{user.title}</p>
              <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-[12px]">
                <div className="flex items-center gap-2 text-muted">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" /> {user.email}
                </div>
                <div className="flex items-center gap-2 text-muted">
                  <Building2 className="h-3.5 w-3.5" aria-hidden="true" /> {org.name}
                </div>
                <div className="flex items-center gap-2 text-muted">
                  <Clock3 className="h-3.5 w-3.5" aria-hidden="true" /> Pacific Time (UTC−8)
                </div>
              </dl>
              <div className="mt-4 rounded-2xl bg-surface-2 p-3.5">
                <p className="eyebrow">Profile completeness</p>
                <Progress value={86} tone="accent" className="mt-2.5" label="Profile completeness" />
                <p className="mt-1.5 text-[11px] text-muted">Add a profile photo and phone number to reach 100%.</p>
              </div>
            </div>
          </section>

          <div className="space-y-4 xl:col-span-8">
            <Panel title="Profile information" description="How your name appears across Nexora.">
              <form onSubmit={saveProfile} className="grid gap-4 sm:grid-cols-2">
                <Field label="Full name" htmlFor="set-name">
                  <Input id="set-name" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} />
                </Field>
                <Field label="Job title" htmlFor="set-title">
                  <Input id="set-title" value={profile.title} onChange={(e) => setProfile({ ...profile, title: e.target.value })} />
                </Field>
                <Field label="Business email" htmlFor="set-email" className="sm:col-span-2">
                  <Input id="set-email" type="email" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} />
                </Field>
                <div className="sm:col-span-2">
                  <Button type="submit" variant="primary">
                    <Save className="h-4 w-4" aria-hidden="true" /> Save profile
                  </Button>
                </div>
              </form>
            </Panel>

            <div className="grid gap-4 md:grid-cols-2">
              <Panel title="Appearance & language" description="Theme and locale preferences.">
                <div className="space-y-4">
                  <div>
                    <p className="mb-2 text-[12px] font-medium text-ink-2">Theme</p>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { value: 'light', label: 'Light', icon: Sun },
                          { value: 'dark', label: 'Dark', icon: Moon },
                        ] as const
                      ).map((option) => {
                        const Icon = option.icon;
                        const active = theme === option.value;
                        return (
                          <button
                            key={option.value}
                            type="button"
                            onClick={() => setTheme(option.value)}
                            className={cn(
                              'flex items-center gap-2 rounded-xl border px-3 py-2.5 text-[12.5px] font-medium transition-colors',
                              active ? 'border-accent/40 bg-accent-soft text-accent' : 'border-line bg-surface text-muted hover:text-ink',
                            )}
                          >
                            <Icon className="h-4 w-4" aria-hidden="true" /> {option.label}
                            {active ? <Check className="ml-auto h-3.5 w-3.5" aria-hidden="true" /> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  <Field label="Language" htmlFor="set-lang">
                    <Select id="set-lang" value={language} onChange={(e) => setLanguage(e.target.value)}>
                      {['English (US)', 'English (UK)', 'Deutsch', 'Français', 'Español', 'العربية', 'हिन्दी'].map((item) => (
                        <option key={item} value={item}>
                          {item}
                        </option>
                      ))}
                    </Select>
                  </Field>
                  <p className="flex items-center gap-1.5 text-[11px] text-muted">
                    <Palette className="h-3.5 w-3.5" aria-hidden="true" /> Theme is saved to this device only.
                  </p>
                </div>
              </Panel>

              <Panel title="Change password" description="Use at least 8 characters.">
                <form onSubmit={changePassword} className="space-y-3">
                  <Field label="Current password" htmlFor="pw-current">
                    <Input id="pw-current" type="password" autoComplete="current-password" value={password.current} onChange={(e) => setPassword({ ...password, current: e.target.value })} />
                  </Field>
                  <Field label="New password" htmlFor="pw-next">
                    <Input id="pw-next" type="password" autoComplete="new-password" value={password.next} onChange={(e) => setPassword({ ...password, next: e.target.value })} />
                  </Field>
                  <Field label="Confirm new password" htmlFor="pw-confirm">
                    <Input id="pw-confirm" type="password" autoComplete="new-password" value={password.confirm} onChange={(e) => setPassword({ ...password, confirm: e.target.value })} />
                  </Field>
                  <Button type="submit" variant="secondary" className="w-full">
                    <KeyRound className="h-4 w-4" aria-hidden="true" /> Update password
                  </Button>
                </form>
              </Panel>
            </div>

            <Panel title="Notification preferences" description="Choose what reaches your inbox.">
              <ul className="divide-y divide-line">
                {NOTIFICATION_PREFS.map((pref) => (
                  <li key={pref.id} className="flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0">
                    <div>
                      <p className="flex items-center gap-1.5 text-[12.5px] font-medium text-ink">
                        <Bell className="h-3.5 w-3.5 text-muted" aria-hidden="true" /> {pref.label}
                      </p>
                      <p className="mt-0.5 text-[11.5px] text-muted">{pref.description}</p>
                    </div>
                    <Toggle checked={Boolean(prefs[pref.id])} onChange={(next) => setPrefs({ ...prefs, [pref.id]: next })} label={pref.label} />
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      ) : null}

      {tab === 'organization' ? (
        <div className="grid gap-4 xl:grid-cols-12">
          <Panel title="Company details" description="Shown on quotations, invoices and purchase orders." className="xl:col-span-8">
            <form onSubmit={saveOrg} className="grid gap-4 sm:grid-cols-2">
              <Field label="Company name" htmlFor="org-name" required>
                <Input id="org-name" value={orgForm.name} onChange={(e) => setOrgForm({ ...orgForm, name: e.target.value })} required />
              </Field>
              <Field label="Industry" htmlFor="org-industry">
                <Input id="org-industry" value={orgForm.industry} onChange={(e) => setOrgForm({ ...orgForm, industry: e.target.value })} />
              </Field>
              <Field label="Business email" htmlFor="org-email">
                <Input id="org-email" type="email" value={orgForm.email} onChange={(e) => setOrgForm({ ...orgForm, email: e.target.value })} />
              </Field>
              <Field label="Phone" htmlFor="org-phone">
                <Input id="org-phone" value={orgForm.phone} onChange={(e) => setOrgForm({ ...orgForm, phone: e.target.value })} />
              </Field>
              <Field label="Address" htmlFor="org-address" className="sm:col-span-2">
                <Input id="org-address" value={orgForm.address} onChange={(e) => setOrgForm({ ...orgForm, address: e.target.value })} />
              </Field>
              <Field label="Tax identification number" htmlFor="org-tax">
                <Input id="org-tax" value={orgForm.taxId} onChange={(e) => setOrgForm({ ...orgForm, taxId: e.target.value })} />
              </Field>
              <Field label="Default currency" htmlFor="org-currency">
                <Select id="org-currency" value={orgForm.currency} onChange={(e) => setOrgForm({ ...orgForm, currency: e.target.value })}>
                  {['USD', 'EUR', 'GBP', 'CAD', 'AED', 'INR'].map((cur) => (
                    <option key={cur} value={cur}>
                      {cur}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Timezone" htmlFor="org-tz">
                <Select id="org-tz" value={orgForm.timezone} onChange={(e) => setOrgForm({ ...orgForm, timezone: e.target.value })}>
                  {['America/Los_Angeles', 'America/New_York', 'Europe/London', 'Europe/Berlin', 'Asia/Dubai', 'Asia/Kolkata'].map((tz) => (
                    <option key={tz} value={tz}>
                      {tz}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Fiscal year starts" htmlFor="org-fy">
                <Select id="org-fy" value={orgForm.fiscalYear} onChange={(e) => setOrgForm({ ...orgForm, fiscalYear: e.target.value })}>
                  {['January', 'April', 'July', 'October'].map((month) => (
                    <option key={month} value={month}>
                      {month}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Date format" htmlFor="org-date" className="sm:col-span-2">
                <Select id="org-date" value={orgForm.dateFormat} onChange={(e) => setOrgForm({ ...orgForm, dateFormat: e.target.value })}>
                  {['DD MMM YYYY', 'MM/DD/YYYY', 'YYYY-MM-DD', 'DD/MM/YYYY'].map((fmt) => (
                    <option key={fmt} value={fmt}>
                      {fmt}
                    </option>
                  ))}
                </Select>
              </Field>
              <div className="sm:col-span-2">
                <Button type="submit" variant="primary">
                  <Save className="h-4 w-4" aria-hidden="true" /> Save organization
                </Button>
              </div>
            </form>
          </Panel>

          <div className="space-y-4 xl:col-span-4">
            <section className="surface-card relative overflow-hidden p-5">
              <div className="pointer-events-none absolute -right-12 -top-14 h-36 w-36 rounded-full bg-accent/15 blur-2xl" aria-hidden="true" />
              <div className="relative flex items-center gap-3">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-nav font-mono text-[13px] font-semibold text-lime">
                  {orgForm.name.split(' ').slice(0, 2).map((w) => w[0]).join('')}
                </span>
                <div>
                  <p className="text-[14px] font-semibold tracking-[-0.02em] text-ink">{orgForm.name}</p>
                  <p className="text-[11.5px] text-muted">{orgForm.industry}</p>
                </div>
              </div>
              <dl className="relative mt-4 space-y-2 text-[12px]">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Plan</dt>
                  <dd className="font-medium text-ink">{org.plan}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Region</dt>
                  <dd className="font-medium text-ink">{org.country}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Currency</dt>
                  <dd className="font-medium text-ink">{orgForm.currency}</dd>
                </div>
              </dl>
              <Button variant="secondary" className="relative mt-4 w-full" onClick={() => toast.success('Logo upload is ready for the backend storage integration')}>
                <Building2 className="h-4 w-4" aria-hidden="true" /> Replace logo
              </Button>
            </section>
            <Panel title="Data & compliance" description="How demo data is handled.">
              <ul className="space-y-2.5 text-[12px] text-ink-2">
                <li className="flex items-start gap-2"><Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" /> Records shown are local demo data and clearly labelled.</li>
                <li className="flex items-start gap-2"><Globe2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" /> API calls use an HttpOnly refresh cookie; no credentials are stored in localStorage.</li>
                <li className="flex items-start gap-2"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted" aria-hidden="true" /> Backend authorization is always the source of truth for permissions.</li>
              </ul>
            </Panel>
          </div>
        </div>
      ) : null}

      {tab === 'team' ? (
        <div className="space-y-4">
          <Panel
            title="Team members"
            description="Invite colleagues, assign roles and control access."
            actions={
              <Button size="sm" variant="primary" onClick={() => setInviteOpen(true)}>
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Invite user
              </Button>
            }
          >
            <DataTable
              rows={team}
              rowKey={(row) => row.id}
              searchKeys={(row) => `${row.name} ${row.email} ${row.role} ${row.department}`}
              placeholder="Search team…"
              pageSize={6}
              columns={[
                {
                  key: 'name',
                  header: 'User',
                  render: (row) => (
                    <div className="flex items-center gap-2.5">
                      <Avatar name={row.name} size="xs" />
                      <div>
                        <p className="font-medium text-ink">{row.name}</p>
                        <p className="text-[11px] text-muted">{row.email}</p>
                      </div>
                    </div>
                  ),
                },
                { key: 'role', header: 'Role', render: (row) => <Badge tone="accent">{row.role}</Badge> },
                { key: 'department', header: 'Department', render: (row) => <span className="text-[11.5px] text-muted">{row.department}</span> },
                { key: 'status', header: 'Status', render: (row) => <StatusBadge status={row.status.toLowerCase()} /> },
                { key: 'lastActive', header: 'Last active', render: (row) => <span className="font-mono text-[10.5px] text-muted">{row.lastActive}</span> },
                {
                  key: 'actions',
                  header: '',
                  align: 'right',
                  render: (row) => (
                    <button
                      type="button"
                      onClick={() => toggleUser(row.id)}
                      className="rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-muted transition-colors hover:border-line-strong hover:text-ink"
                    >
                      {row.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                  ),
                },
              ]}
            />
          </Panel>

          <Panel title="Role permissions" description="Default module access for each role.">
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {ROLE_MATRIX.map((row) => (
                <article key={row.role} className="rounded-2xl border border-line bg-surface-2/50 p-4">
                  <div className="flex items-center gap-2">
                    <UsersRound className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <h3 className="text-[12.5px] font-semibold text-ink">{row.role}</h3>
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{row.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {row.modules.map((mod) => (
                      <Badge key={mod} tone="neutral">
                        {mod}
                      </Badge>
                    ))}
                  </div>
                </article>
              ))}
            </div>
            <p className="mt-3 text-[11px] text-muted">Frontend checks hide actions for clarity. The NestJS API enforces every permission.</p>
          </Panel>

          <div className="grid gap-4 lg:grid-cols-2">
            <Panel title="Recent audit trail" description="Security-relevant workspace activity.">
              <ul className="divide-y divide-line">
                {AUDIT_TRAIL.map((entry) => (
                  <li key={entry.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent">
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] text-ink-2">
                        <span className="font-semibold text-ink">{entry.actor}</span> · {entry.action}
                      </p>
                      <p className="truncate text-[11px] text-muted">{entry.resource}</p>
                    </div>
                    <span className="shrink-0 font-mono text-[9.5px] text-muted">{entry.time}</span>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel title="Active sessions" description="Devices signed in to your account.">
              <ul className="space-y-2.5">
                {ACTIVE_SESSIONS.map((session) => (
                  <li key={session.id} className="flex items-center gap-3 rounded-2xl border border-line bg-surface-2/50 p-3.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface text-ink-2 ring-1 ring-line">
                      {session.device.includes('mobile') ? <Smartphone className="h-4 w-4" aria-hidden="true" /> : <Laptop className="h-4 w-4" aria-hidden="true" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 text-[12.5px] font-medium text-ink">
                        {session.device}
                        {session.current ? <Badge tone="success">This device</Badge> : null}
                      </p>
                      <p className="truncate font-mono text-[10px] text-muted">
                        {session.location} · {session.ip} · {session.lastActive}
                      </p>
                    </div>
                    {!session.current ? (
                      <button type="button" onClick={() => toast.success('Session revoked')} className="rounded-lg border border-line px-2 py-1 text-[11px] font-medium text-danger transition-colors hover:bg-danger-bg">
                        Revoke
                      </button>
                    ) : null}
                  </li>
                ))}
              </ul>
            </Panel>
          </div>
        </div>
      ) : null}

      <Modal
        open={inviteOpen}
        onClose={() => setInviteOpen(false)}
        title="Invite a team member"
        description="They will receive an email invitation to join the organization."
        footer={
          <>
            <Button variant="secondary" onClick={() => setInviteOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="invite-form">
              Send invitation
            </Button>
          </>
        }
      >
        <form id="invite-form" onSubmit={sendInvite} className="grid gap-4 sm:grid-cols-2">
          <Field label="Full name" htmlFor="inv-name" required>
            <Input id="inv-name" value={invite.name} onChange={(e) => setInvite({ ...invite, name: e.target.value })} placeholder="Jordan Lee" required />
          </Field>
          <Field label="Work email" htmlFor="inv-email" required>
            <Input id="inv-email" type="email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} placeholder="jordan@northstar.demo" required />
          </Field>
          <Field label="Role" htmlFor="inv-role">
            <Select id="inv-role" value={invite.role} onChange={(e) => setInvite({ ...invite, role: e.target.value })}>
              {ROLE_MATRIX.map((row) => (
                <option key={row.role} value={row.role}>
                  {row.role}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Department" htmlFor="inv-dept">
            <Select id="inv-dept" value={invite.department} onChange={(e) => setInvite({ ...invite, department: e.target.value })}>
              {['Operations', 'Production', 'Sales', 'Finance', 'People'].map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </Select>
          </Field>
        </form>
      </Modal>
    </div>
  );
}
