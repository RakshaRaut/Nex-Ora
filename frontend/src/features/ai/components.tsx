import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Check,
  CircleDollarSign,
  ClipboardCheck,
  Lightbulb,
  PackageSearch,
  ShieldCheck,
  SendHorizontal,
  Sparkles,
  TriangleAlert,
  UsersRound,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Badge, Button } from '@/components/ui/primitives';
import { LogoMark } from '@/components/common';
import { toolLabel } from './engine';
import type { AIActionField, AIBlock, AIMessage, AIToolName } from './types';

/* ------------------------------ Message renderer ---------------------------- */

interface MessageViewProps {
  message: AIMessage;
  onPrompt?: (prompt: string) => void;
  onDecision?: (messageId: string, blockId: string, decision: 'approved' | 'rejected') => void;
  compact?: boolean;
}

export function AIMessageView({ message, onPrompt, onDecision, compact = false }: MessageViewProps) {
  if (message.role === 'user') {
    return (
      <div className="flex justify-end">
        <div className="max-w-[88%] rounded-[20px] rounded-br-md bg-ink px-4 py-2.5 text-[13.5px] leading-relaxed text-canvas">
          {message.text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-nav text-lime">
        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
      </span>
      <div className={cn('min-w-0 flex-1 space-y-3', compact ? 'max-w-full' : 'max-w-[760px]')}>
        {message.blocks?.map((block, index) => (
          <AIBlockView
            key={`${message.id}-${index}`}
            block={block}
            onPrompt={onPrompt}
            onDecision={
              block.type === 'action' && onDecision
                ? (decision) => onDecision(message.id, block.id, decision)
                : undefined
            }
            compact={compact}
          />
        ))}
      </div>
    </div>
  );
}

function AIBlockView({
  block,
  onPrompt,
  onDecision,
  compact,
}: {
  block: AIBlock;
  onPrompt?: (prompt: string) => void;
  onDecision?: (decision: 'approved' | 'rejected') => void;
  compact: boolean;
}) {
  switch (block.type) {
    case 'text':
      return <p className="text-[13.5px] leading-[1.7] text-ink-2">{block.text}</p>;

    case 'metrics':
      return (
        <div className={cn('grid gap-2', compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3')}>
          {block.items.map((item, i) => (
            <motion.div
              key={item.label}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.06 * i }}
              className="rounded-xl border border-line bg-surface-2 px-3 py-2.5"
            >
              <p className="truncate text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">{item.label}</p>
              <p className="num mt-1.5 text-[19px] font-semibold leading-none text-ink">{item.value}</p>
              {item.delta ? (
                <p
                  className={cn(
                    'mt-1.5 text-[11px] font-medium',
                    item.direction === 'up' && 'text-success',
                    item.direction === 'down' && 'text-warning',
                    (!item.direction || item.direction === 'neutral') && 'text-muted',
                  )}
                >
                  {item.delta}
                </p>
              ) : null}
            </motion.div>
          ))}
        </div>
      );

    case 'table':
      return (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          {block.title ? (
            <div className="flex items-center justify-between border-b border-line px-3.5 py-2.5">
              <p className="text-[12px] font-semibold text-ink">{block.title}</p>
              <span className="font-mono text-[10px] text-faint">{block.rows.length} rows</span>
            </div>
          ) : null}
          <div className="overflow-x-auto">
            <table className="w-full min-w-[440px] text-left text-[12px]">
              <thead>
                <tr className="border-b border-line bg-surface-2">
                  {block.columns.map((col, i) => (
                    <th
                      key={col}
                      className={cn(
                        'whitespace-nowrap px-3.5 py-2 font-mono text-[9.5px] font-medium uppercase tracking-[0.1em] text-muted',
                        block.align?.[i] === 'right' && 'text-right',
                      )}
                    >
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.rows.map((row, ri) => (
                  <tr key={ri} className="border-b border-line last:border-0 hover:bg-surface-2/60">
                    {row.map((cell, ci) => (
                      <td
                        key={ci}
                        className={cn(
                          'whitespace-nowrap px-3.5 py-2.5 text-ink-2',
                          ci === 0 && 'font-medium text-ink',
                          block.align?.[ci] === 'right' && 'num text-right',
                        )}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );

    case 'bars':
      return (
        <div className="rounded-xl border border-line bg-surface p-4">
          {block.title ? <p className="mb-3.5 text-[12px] font-semibold text-ink">{block.title}</p> : null}
          <div className="space-y-3">
            {block.items.map((item, i) => (
              <div key={item.label}>
                <div className="mb-1.5 flex items-center justify-between gap-3 text-[12px]">
                  <span className="text-ink-2">{item.label}</span>
                  <span className="num font-medium text-ink">{item.display}</span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-3">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: item.color ?? 'var(--accent)' }}
                    initial={{ width: 0 }}
                    animate={{ width: `${item.value}%` }}
                    transition={{ duration: 0.6, delay: 0.05 * i, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'recommendation':
      return (
        <div className="rounded-2xl border border-accent/15 bg-accent-soft p-4">
          <div className="flex items-start gap-3">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface/70 text-accent">
              <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-semibold text-ink">{block.title}</p>
              <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{block.body}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {block.impact ? (
                  <Badge tone="accent" className="bg-surface/70">
                    <BarChart3 className="h-3 w-3" aria-hidden="true" />
                    {block.impact}
                  </Badge>
                ) : null}
                {block.prompt && onPrompt ? (
                  <button
                    type="button"
                    onClick={() => onPrompt(block.prompt as string)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-accent hover:underline"
                  >
                    Ask a follow-up <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      );

    case 'warning':
      return (
        <div className="flex items-start gap-3 rounded-2xl border border-warning/20 bg-warning-bg p-4">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0 text-warning" aria-hidden="true" />
          <div>
            <p className="text-[12.5px] font-semibold text-ink">{block.title}</p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-ink-2">{block.body}</p>
          </div>
        </div>
      );

    case 'suggestions':
      return onPrompt ? (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {block.prompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => onPrompt(prompt)}
              className="group inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[11.5px] font-medium text-ink-2 transition-colors hover:border-accent/30 hover:bg-accent-soft hover:text-accent"
            >
              {prompt}
              <ArrowRight className="h-3 w-3 opacity-40 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : null;

    case 'action':
      return <AIActionCard block={block} onDecision={onDecision} />;

    default:
      return null;
  }
}

/* ------------------------------- Action card ------------------------------- */

function FieldGrid({ fields }: { fields: AIActionField[] }) {
  return (
    <dl className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
      {fields.map((field) => (
        <div key={field.label} className="min-w-0">
          <dt className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-muted">{field.label}</dt>
          <dd className="mt-0.5 truncate text-[12.5px] font-medium text-ink" title={field.value}>
            {field.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function AIActionCard({
  block,
  onDecision,
}: {
  block: Extract<AIBlock, { type: 'action' }>;
  onDecision?: (decision: 'approved' | 'rejected') => void;
}) {
  const status = block.status;
  return (
    <div
      className={cn(
        'overflow-hidden rounded-2xl border bg-surface shadow-[0_10px_30px_-24px_rgba(16,24,47,0.4)]',
        status === 'pending' && 'border-accent/25',
        status === 'executed' && 'border-success/30',
        status === 'rejected' && 'border-line',
      )}
    >
      <div
        className={cn(
          'flex items-center justify-between gap-3 px-4 py-2.5',
          status === 'pending' && 'bg-accent-soft',
          status === 'executed' && 'bg-success-bg',
          status === 'rejected' && 'bg-surface-2',
        )}
      >
        <span className="flex items-center gap-2 text-[11.5px] font-semibold">
          <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
          {status === 'pending' ? 'Action preview' : status === 'executed' ? 'Action executed' : 'Action rejected'}
        </span>
        <Badge tone={status === 'pending' ? 'accent' : status === 'executed' ? 'success' : 'danger'} className="bg-surface/80">
          {status === 'pending' ? 'Approval required' : status === 'executed' ? 'Completed' : 'No changes made'}
        </Badge>
      </div>
      <div className="space-y-4 p-4">
        <div>
          <p className="text-[14px] font-semibold tracking-[-0.01em] text-ink">{block.title}</p>
          <p className="mt-1 text-[12.5px] leading-relaxed text-muted">{block.description}</p>
        </div>
        <div className="rounded-xl border border-line bg-surface-2 p-3.5">
          <FieldGrid fields={block.fields} />
        </div>

        <AnimatePresence initial={false} mode="wait">
          {status === 'pending' ? (
            <motion.div key="pending" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, height: 0 }}>
              <div className="flex items-start gap-2 rounded-xl bg-surface-2 px-3 py-2.5 text-[11.5px] leading-relaxed text-muted">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent" aria-hidden="true" />
                <p>{block.note}</p>
              </div>
              <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Button variant="secondary" size="sm" onClick={() => onDecision?.('rejected')}>
                  <X className="h-3.5 w-3.5" aria-hidden="true" /> Reject
                </Button>
                <Button variant="accent" size="sm" onClick={() => onDecision?.('approved')}>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" /> Approve &amp; execute
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key={status}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={cn(
                'flex items-start gap-2.5 rounded-xl px-3 py-3 text-[12.5px] leading-relaxed',
                status === 'executed' ? 'bg-success-bg text-ink-2' : 'bg-surface-2 text-muted',
              )}
              role="status"
            >
              {status === 'executed' ? (
                <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-success" aria-hidden="true" />
              ) : (
                <X className="mt-0.5 h-4 w-4 shrink-0 text-danger" aria-hidden="true" />
              )}
              <p>{block.result}</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

/* ----------------------------- Thinking indicator ---------------------------- */

export function AIThinkingIndicator({ tool }: { tool: AIToolName | null }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex items-start gap-3"
      role="status"
      aria-live="polite"
    >
      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[9px] bg-nav text-lime">
        <Sparkles className="h-3.5 w-3.5 animate-pulse" aria-hidden="true" />
      </span>
      <div className="rounded-2xl rounded-tl-md border border-line bg-surface px-4 py-3">
        <div className="flex items-center gap-2.5">
          <span className="flex gap-1" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <motion.span
                key={i}
                className="h-1.5 w-1.5 rounded-full bg-accent"
                animate={{ opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
                transition={{ duration: 1, repeat: Infinity, delay: i * 0.16 }}
              />
            ))}
          </span>
          <span className="text-[12.5px] font-medium text-ink">{tool ? toolLabel(tool) : 'Thinking'}</span>
        </div>
        <p className="mt-1.5 font-mono text-[10px] uppercase tracking-[0.08em] text-faint">
          Checking permissions · Demo workspace
        </p>
      </div>
    </motion.div>
  );
}

/* ------------------------------- Prompt starters ---------------------------- */

const PROMPT_CARDS: { prompt: string; hint: string; icon: typeof CircleDollarSign; tint: string }[] = [
  { prompt: 'Show this month’s revenue', hint: 'Revenue, orders and margin at a glance', icon: CircleDollarSign, tint: '#4f46e5' },
  { prompt: 'Which products are below reorder level?', hint: 'Spot stockouts before they happen', icon: PackageSearch, tint: '#b45309' },
  { prompt: 'Analyze our sales performance', hint: 'What is driving growth this month', icon: BarChart3, tint: '#0f766e' },
  { prompt: 'Show employees with pending leave requests', hint: 'Approvals and cover risks', icon: UsersRound, tint: '#7c3aed' },
  { prompt: 'Compare this month’s expenses with last month', hint: 'Where spend is accelerating', icon: ClipboardCheck, tint: '#be123c' },
  { prompt: 'Summarize pending purchase orders', hint: 'What is blocking the build plan', icon: ClipboardCheck, tint: '#0369a1' },
];

export function AIPromptCards({ onPrompt, compact = false }: { onPrompt: (prompt: string) => void; compact?: boolean }) {
  if (compact) {
    return (
      <div className="flex flex-wrap gap-1.5">
        {['Show this month’s revenue', 'Which products are below reorder level?', 'Summarize pending purchase orders', 'Analyze our sales performance'].map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => onPrompt(prompt)}
            className="rounded-full border border-line bg-surface px-3 py-1.5 text-left text-[11.5px] font-medium text-ink-2 transition-colors hover:border-accent/30 hover:bg-accent-soft hover:text-accent"
          >
            {prompt}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="grid gap-2.5 sm:grid-cols-2">
      {PROMPT_CARDS.map(({ prompt, hint, icon: Icon, tint }, index) => (
        <motion.button
          key={prompt}
          type="button"
          onClick={() => onPrompt(prompt)}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.04 * index, duration: 0.35 }}
          className="group flex items-start gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-accent/25 hover:shadow-card"
        >
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]"
            style={{ backgroundColor: `color-mix(in srgb, ${tint} 12%, transparent)`, color: tint }}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[12.5px] font-medium leading-snug text-ink">{prompt}</span>
            <span className="mt-0.5 block text-[11.5px] text-muted">{hint}</span>
          </span>
          <ArrowRight
            className="mt-1 h-3.5 w-3.5 shrink-0 text-faint transition-all group-hover:translate-x-0.5 group-hover:text-accent"
            aria-hidden="true"
          />
        </motion.button>
      ))}
    </div>
  );
}

/* ---------------------------------- Shared --------------------------------- */

export function AIComposer({
  onSend,
  disabled,
  autoFocus = false,
  placeholder = 'Ask about revenue, stock, people or operations…',
}: {
  onSend: (text: string) => void;
  disabled?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
}) {
  const [value, setValue] = useState('');

  const submit = () => {
    const text = value.trim();
    if (!text || disabled) return;
    onSend(text);
    setValue('');
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="relative rounded-2xl border border-line bg-surface p-2 shadow-[0_10px_30px_-24px_rgba(16,24,47,0.4)] transition-all focus-within:border-accent/50 focus-within:ring-4 focus-within:ring-accent/10"
    >
      <label htmlFor="ai-composer" className="sr-only">
        Message Nexora AI
      </label>
      <textarea
        id="ai-composer"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            submit();
          }
        }}
        rows={2}
        autoFocus={autoFocus}
        placeholder={placeholder}
        disabled={disabled}
        className="max-h-32 min-h-[48px] w-full resize-none bg-transparent px-2.5 py-1.5 text-[13.5px] leading-relaxed text-ink outline-none placeholder:text-faint disabled:opacity-60"
      />
      <div className="flex items-center justify-between gap-2 px-1.5 pb-0.5 pt-1">
        <span className="hidden items-center gap-1.5 font-mono text-[10px] text-faint sm:flex">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          Sensitive actions need your approval
        </span>
        <span className="font-mono text-[10px] text-faint sm:hidden">Enter to send</span>
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          aria-label="Send message"
          className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-ink text-canvas transition-all hover:opacity-90 active:scale-95 disabled:opacity-30"
        >
          <SendHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

export function AIOrb({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dims = { sm: 'h-8 w-8', md: 'h-12 w-12', lg: 'h-16 w-16' };
  return (
    <span className={cn('orb relative inline-flex items-center justify-center rounded-[30%] bg-nav shadow-[0_18px_40px_-16px_rgba(79,70,229,0.7)]', dims[size])}>
      <span className="absolute inset-0 rounded-[30%] bg-[radial-gradient(circle_at_30%_20%,rgba(201,242,107,0.3),transparent_55%)]" />
      <LogoMark size={size === 'lg' ? 34 : size === 'md' ? 26 : 18} className="relative bg-transparent text-lime" />
    </span>
  );
}
