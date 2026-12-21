import { useState, type FormEvent } from 'react';
import {
  Award,
  Briefcase,
  GraduationCap,
  Mail,
  MapPin,
  Pencil,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { PageHeader } from '@/components/common';
import { Avatar, Badge, Button, Field, Input, Modal, Select, Textarea } from '@/components/ui/primitives';
import { InfoRow } from '@/components/ui/table';
import { useProfile, useUpdateProfile } from '../hooks/useEmployeeData';
import { employeeErrorMessage } from '../services/errors';
import { DEFAULT_EMPLOYEE_PERMISSIONS } from '../permissions';
import { PageSkeleton, QueryError } from '../components/shared';
import { formatDateLong, formatDateShort } from '../lib/dates';
import type { EmployeeProfile, ProfileUpdate, SkillItem } from '../types';

const SKILL_LEVELS: SkillItem['level'][] = ['Beginner', 'Intermediate', 'Advanced', 'Expert'];

interface ProfileFormState {
  personalEmail: string;
  phone: string;
  address: string;
  country: string;
  emergencyName: string;
  emergencyRelation: string;
  emergencyPhone: string;
  skills: SkillItem[];
}

function toFormState(profile: EmployeeProfile): ProfileFormState {
  return {
    personalEmail: profile.personalEmail,
    phone: profile.phone,
    address: profile.address,
    country: profile.country,
    emergencyName: profile.emergencyContact.name,
    emergencyRelation: profile.emergencyContact.relation,
    emergencyPhone: profile.emergencyContact.phone,
    skills: profile.skills.map((skill) => ({ ...skill })),
  };
}

export function EmployeeProfilePage() {
  const { data: profile, isLoading, isError, error, refetch } = useProfile();
  const updateProfile = useUpdateProfile();
  const permissions = DEFAULT_EMPLOYEE_PERMISSIONS;

  const [editOpen, setEditOpen] = useState(false);
  const [form, setForm] = useState<ProfileFormState | null>(null);
  const [newSkill, setNewSkill] = useState('');
  const [newSkillLevel, setNewSkillLevel] = useState<SkillItem['level']>('Intermediate');
  const [errors, setErrors] = useState<Record<string, string>>({});

  if (isLoading) return <PageSkeleton cards={3} />;
  if (isError || !profile) {
    return <QueryError message={employeeErrorMessage(error)} onRetry={() => refetch()} />;
  }

  const openEdit = () => {
    if (!permissions.editProfile) {
      toast.error('Profile editing is not available for your account.');
      return;
    }
    setForm(toFormState(profile));
    setNewSkill('');
    setErrors({});
    setEditOpen(true);
  };

  const closeEdit = () => {
    if (updateProfile.isPending) return;
    setEditOpen(false);
    setForm(null);
  };

  const addSkill = () => {
    if (!form) return;
    const name = newSkill.trim();
    if (!name) return;
    if (form.skills.some((skill) => skill.name.toLowerCase() === name.toLowerCase())) {
      toast.error('That skill is already on your profile.');
      return;
    }
    setForm({ ...form, skills: [...form.skills, { name, level: newSkillLevel }] });
    setNewSkill('');
  };

  const removeSkill = (name: string) => {
    if (!form) return;
    setForm({ ...form, skills: form.skills.filter((skill) => skill.name !== name) });
  };

  const validate = (state: ProfileFormState): Record<string, string> => {
    const next: Record<string, string> = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(state.personalEmail.trim())) {
      next.personalEmail = 'Enter a valid personal email address.';
    }
    if (!/^[+0-9()\-\s]{7,20}$/.test(state.phone.trim())) {
      next.phone = 'Enter a valid phone number (7–20 digits).';
    }
    if (state.address.trim().length < 5) next.address = 'Enter your address.';
    if (state.country.trim().length < 2) next.country = 'Enter your country.';
    if (state.emergencyName.trim().length < 2) next.emergencyName = 'Enter the contact name.';
    if (state.emergencyRelation.trim().length < 2) next.emergencyRelation = 'Enter the relationship.';
    if (!/^[+0-9()\-\s]{7,20}$/.test(state.emergencyPhone.trim())) {
      next.emergencyPhone = 'Enter a valid phone number.';
    }
    return next;
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!form) return;
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const patch: ProfileUpdate = {
      personalEmail: form.personalEmail.trim(),
      phone: form.phone.trim(),
      address: form.address.trim(),
      country: form.country.trim(),
      emergencyContact: {
        name: form.emergencyName.trim(),
        relation: form.emergencyRelation.trim(),
        phone: form.emergencyPhone.trim(),
      },
      skills: form.skills,
    };

    updateProfile.mutate(patch, {
      onSuccess: () => {
        toast.success('Profile updated', { description: 'Your personal details were saved.' });
        setEditOpen(false);
        setForm(null);
      },
      onError: (mutationError) => {
        toast.error('Could not update profile', { description: employeeErrorMessage(mutationError) });
      },
    });
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" /> Employee profile
          </>
        }
        title="My Profile"
        description="Your personal details, employment record and professional background. Employment fields are managed by HR."
        actions={
          <Button variant="primary" onClick={openEdit}>
            <Pencil className="h-4 w-4" aria-hidden="true" /> Edit profile
          </Button>
        }
      />

      {/* Identity banner */}
      <section className="surface-card relative mb-4 overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-accent/10 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <Avatar name={profile.name} src={profile.avatar} size="xl" color="#172554" className="ring-4 ring-surface" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[22px] font-semibold tracking-[-0.03em] text-ink">{profile.name}</h2>
              <Badge tone={profile.status === 'Active' ? 'success' : profile.status === 'Probation' ? 'warning' : profile.status === 'On leave' ? 'info' : 'neutral'}>
                {profile.status}
              </Badge>
            </div>
            <p className="mt-1 text-[13.5px] font-medium text-ink-2">
              {profile.designation} · {profile.department}
            </p>
            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[12px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <UserRound className="h-3.5 w-3.5" aria-hidden="true" /> <span className="font-mono">{profile.id}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" /> {profile.workEmail}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" aria-hidden="true" /> {profile.location}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Briefcase className="h-3.5 w-3.5" aria-hidden="true" /> Joined {formatDateLong(profile.joined)}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-3">
        {/* Left column */}
        <div className="space-y-4">
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="eyebrow">Personal</p>
                <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-ink">Contact details</h2>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-accent-soft text-accent">
                <Phone className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <dl>
              <InfoRow label="Personal email">{profile.personalEmail || '—'}</InfoRow>
              <InfoRow label="Phone">{profile.phone || '—'}</InfoRow>
              <InfoRow label="Date of birth">{formatDateLong(profile.dateOfBirth)}</InfoRow>
              <InfoRow label="Gender">{profile.gender || '—'}</InfoRow>
              <InfoRow label="Address">
                <span className="block max-w-[220px] sm:max-w-none">{profile.address || '—'}</span>
              </InfoRow>
              <InfoRow label="Country">{profile.country || '—'}</InfoRow>
            </dl>
          </section>

          <section className="surface-card p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="eyebrow">Safety</p>
                <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-ink">Emergency contact</h2>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-danger-bg text-danger">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            <dl>
              <InfoRow label="Name">{profile.emergencyContact.name || '—'}</InfoRow>
              <InfoRow label="Relationship">{profile.emergencyContact.relation || '—'}</InfoRow>
              <InfoRow label="Phone">{profile.emergencyContact.phone || '—'}</InfoRow>
            </dl>
            <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
              HR uses this contact only for urgent situations during work hours.
            </p>
          </section>
        </div>

        {/* Middle column */}
        <div className="space-y-4">
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-3">
              <p className="eyebrow">Employment</p>
              <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-ink">Job details</h2>
            </div>
            <dl>
              <InfoRow label="Employee ID">
                <span className="font-mono">{profile.id}</span>
              </InfoRow>
              <InfoRow label="Designation">{profile.designation}</InfoRow>
              <InfoRow label="Department">{profile.department}</InfoRow>
              <InfoRow label="Employment type">{profile.employmentType}</InfoRow>
              <InfoRow label="Work email">{profile.workEmail}</InfoRow>
              <InfoRow label="Work phone">{profile.workPhone || '—'}</InfoRow>
              <InfoRow label="Manager">{profile.manager}</InfoRow>
              <InfoRow label="Manager email">{profile.managerEmail}</InfoRow>
              <InfoRow label="Work location">{profile.location}</InfoRow>
              <InfoRow label="Joined">{formatDateLong(profile.joined)}</InfoRow>
              <InfoRow label="Status">{profile.status}</InfoRow>
            </dl>
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
              These fields are read-only. Contact HR if something needs to change.
            </p>
          </section>

          <section className="surface-card p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="eyebrow">Education</p>
                <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-ink">Academic background</h2>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-info-bg text-info">
                <GraduationCap className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            {profile.education.length === 0 ? (
              <p className="text-[12.5px] text-muted">No education records.</p>
            ) : (
              <ul className="space-y-3">
                {profile.education.map((item) => (
                  <li key={`${item.degree}-${item.institution}`} className="border-b border-line/70 pb-3 last:border-0 last:pb-0">
                    <p className="text-[13px] font-medium text-ink">{item.degree}</p>
                    <p className="mt-0.5 text-[12px] text-muted">
                      {item.institution} · {item.year}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.07em] text-faint">Grade: {item.grade}</p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right column */}
        <div className="space-y-4">
          <section className="surface-card p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="eyebrow">Capabilities</p>
                <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-ink">Skills</h2>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-lime/60 text-lime-ink">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            {profile.skills.length === 0 ? (
              <p className="text-[12.5px] text-muted">No skills added yet. Use Edit profile to add some.</p>
            ) : (
              <ul className="space-y-2">
                {profile.skills.map((skill) => (
                  <li key={skill.name} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/60 px-3.5 py-2.5">
                    <span className="text-[12.5px] font-medium text-ink">{skill.name}</span>
                    <Badge tone={skill.level === 'Expert' ? 'success' : skill.level === 'Advanced' ? 'accent' : skill.level === 'Intermediate' ? 'info' : 'neutral'}>
                      {skill.level}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="surface-card p-5 sm:p-6">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div>
                <p className="eyebrow">Certifications</p>
                <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-ink">Professional credentials</h2>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-warning-bg text-warning">
                <Award className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>
            {profile.certifications.length === 0 ? (
              <p className="text-[12.5px] text-muted">No certifications on file.</p>
            ) : (
              <ul className="space-y-3">
                {profile.certifications.map((item) => (
                  <li key={item.name} className="border-b border-line/70 pb-3 last:border-0 last:pb-0">
                    <p className="text-[13px] font-medium text-ink">{item.name}</p>
                    <p className="mt-0.5 text-[12px] text-muted">{item.issuer}</p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.07em] text-faint">
                      Issued {formatDateShort(item.issued)}
                      {item.expires ? ` · expires ${formatDateShort(item.expires)}` : ' · no expiry'}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="surface-card p-5 sm:p-6">
            <div className="mb-3">
              <p className="eyebrow">Experience</p>
              <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-ink">Work history</h2>
            </div>
            {profile.experience.length === 0 ? (
              <p className="text-[12.5px] text-muted">No previous experience on file.</p>
            ) : (
              <ul className="space-y-3">
                {profile.experience.map((item) => (
                  <li key={`${item.company}-${item.role}`} className="border-b border-line/70 pb-3 last:border-0 last:pb-0">
                    <p className="text-[13px] font-medium text-ink">{item.role}</p>
                    <p className="mt-0.5 text-[12px] text-muted">{item.company}</p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.07em] text-faint">
                      {formatDateShort(item.from)} – {formatDateShort(item.to)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="surface-card p-5 sm:p-6">
            <div className="mb-3">
              <p className="eyebrow">Learning</p>
              <h2 className="mt-1 text-[15px] font-semibold tracking-[-0.02em] text-ink">Training</h2>
            </div>
            {profile.training.length === 0 ? (
              <p className="text-[12.5px] text-muted">No training records yet.</p>
            ) : (
              <ul className="space-y-3">
                {profile.training.map((item) => (
                  <li key={`${item.title}-${item.completed}`} className="border-b border-line/70 pb-3 last:border-0 last:pb-0">
                    <p className="text-[13px] font-medium text-ink">{item.title}</p>
                    <p className="mt-0.5 text-[12px] text-muted">{item.provider}</p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.07em] text-faint">
                      Completed {formatDateShort(item.completed)} · {item.hours} hours
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      {/* Edit modal */}
      <Modal
        open={editOpen && form !== null}
        onClose={closeEdit}
        title="Edit profile"
        description="Update your personal contact details, emergency contact and skills. Employment fields stay read-only."
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={closeEdit} disabled={updateProfile.isPending}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" form="employee-profile-form" loading={updateProfile.isPending}>
              Save changes
            </Button>
          </>
        }
      >
        {form ? (
          <form id="employee-profile-form" onSubmit={submit} className="space-y-5" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Personal email" htmlFor="profile-personal-email" required error={errors.personalEmail}>
                <Input
                  id="profile-personal-email"
                  type="email"
                  value={form.personalEmail}
                  onChange={(event) => setForm({ ...form, personalEmail: event.target.value })}
                  autoComplete="email"
                />
              </Field>
              <Field label="Phone" htmlFor="profile-phone" required error={errors.phone}>
                <Input
                  id="profile-phone"
                  type="tel"
                  value={form.phone}
                  onChange={(event) => setForm({ ...form, phone: event.target.value })}
                  autoComplete="tel"
                />
              </Field>
            </div>

            <div className="grid gap-4 sm:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <Field label="Address" htmlFor="profile-address" required error={errors.address}>
                <Textarea
                  id="profile-address"
                  value={form.address}
                  onChange={(event) => setForm({ ...form, address: event.target.value })}
                  rows={2}
                  className="min-h-20"
                  autoComplete="street-address"
                />
              </Field>
              <Field label="Country" htmlFor="profile-country" required error={errors.country}>
                <Input
                  id="profile-country"
                  value={form.country}
                  onChange={(event) => setForm({ ...form, country: event.target.value })}
                  autoComplete="country-name"
                />
              </Field>
            </div>

            <fieldset className="rounded-2xl border border-line bg-surface-2/50 p-4">
              <legend className="px-1.5 text-[12.5px] font-semibold text-ink">Emergency contact</legend>
              <div className="mt-1 grid gap-4 sm:grid-cols-3">
                <Field label="Name" htmlFor="profile-emergency-name" required error={errors.emergencyName}>
                  <Input
                    id="profile-emergency-name"
                    value={form.emergencyName}
                    onChange={(event) => setForm({ ...form, emergencyName: event.target.value })}
                  />
                </Field>
                <Field label="Relationship" htmlFor="profile-emergency-relation" required error={errors.emergencyRelation}>
                  <Input
                    id="profile-emergency-relation"
                    value={form.emergencyRelation}
                    onChange={(event) => setForm({ ...form, emergencyRelation: event.target.value })}
                  />
                </Field>
                <Field label="Phone" htmlFor="profile-emergency-phone" required error={errors.emergencyPhone}>
                  <Input
                    id="profile-emergency-phone"
                    type="tel"
                    value={form.emergencyPhone}
                    onChange={(event) => setForm({ ...form, emergencyPhone: event.target.value })}
                  />
                </Field>
              </div>
            </fieldset>

            <div>
              <p className="mb-2 text-[12.5px] font-semibold text-ink">Skills</p>
              {form.skills.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line px-3.5 py-3 text-[12px] text-muted">No skills yet. Add one below.</p>
              ) : (
                <ul className="flex flex-wrap gap-2">
                  {form.skills.map((skill) => (
                    <li
                      key={skill.name}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 py-1 pl-3 pr-1.5 text-[12px] text-ink-2"
                    >
                      {skill.name}
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-faint">{skill.level}</span>
                      <button
                        type="button"
                        onClick={() => removeSkill(skill.name)}
                        aria-label={`Remove ${skill.name}`}
                        className="flex h-5 w-5 items-center justify-center rounded-full text-muted transition-colors hover:bg-danger-bg hover:text-danger"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="mt-3 grid gap-2 sm:grid-cols-[minmax(0,1fr)_160px_auto]">
                <Input
                  value={newSkill}
                  onChange={(event) => setNewSkill(event.target.value)}
                  placeholder="Add a skill, for example Figma"
                  aria-label="New skill name"
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault();
                      addSkill();
                    }
                  }}
                />
                <Select
                  value={newSkillLevel}
                  onChange={(event) => setNewSkillLevel(event.target.value as SkillItem['level'])}
                  aria-label="Skill level"
                >
                  {SKILL_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </Select>
                <Button type="button" variant="secondary" onClick={addSkill} className={cn(!newSkill.trim() && 'opacity-60')}>
                  Add skill
                </Button>
              </div>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
