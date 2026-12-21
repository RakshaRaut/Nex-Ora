import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bot,
  Check,
  ChevronRight,
  Clock3,
  MessageSquarePlus,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/stores/useAuthStore';
import { useAIStore } from '@/stores/useAIStore';
import { useCurrentOrg } from '@/stores/useAppStore';
import { Badge, Button, IconButton } from '@/components/ui/primitives';
import {
  AIComposer,
  AIMessageView,
  AIOrb,
  AIPromptCards,
  AIThinkingIndicator,
} from './components';
import type { AIToolName } from './types';

const CONNECTED_TOOLS: { name: AIToolName; label: string; write?: boolean }[] = [
  { name: 'get_sales_summary', label: 'Sales summary' },
  { name: 'get_inventory_status', label: 'Inventory status' },
  { name: 'get_low_stock_products', label: 'Low-stock products' },
  { name: 'get_pending_purchase_orders', label: 'Open purchase orders' },
  { name: 'get_employee_leave_balance', label: 'Leave balances' },
  { name: 'get_supplier_information', label: 'Supplier information' },
  { name: 'analyze_expenses', label: 'Expense analysis' },
  { name: 'generate_business_report', label: 'Business report' },
  { name: 'create_purchase_requisition', label: 'Purchase requisition', write: true },
  { name: 'create_sales_order_draft', label: 'Sales order draft', write: true },
];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

export function AIAssistantPage() {
  const user = useAuthStore((s) => s.user);
  const org = useCurrentOrg();
  const {
    conversations,
    activeId,
    isThinking,
    thinkingTool,
    auditLog,
    newChat,
    selectChat,
    deleteChat,
    sendMessage,
    decideAction,
  } = useAIStore();
  const [mobileHistory, setMobileHistory] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const active = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? conversations[0],
    [conversations, activeId],
  );

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' });
  }, [active?.messages.length, isThinking, activeId]);

  const handleDecision = (messageId: string, blockId: string, decision: 'approved' | 'rejected') => {
    decideAction(messageId, blockId, decision);
    if (decision === 'approved') {
      toast.success('Action executed in demo workspace', {
        description: 'A draft was created and logged. Connect the NestJS agent to perform real writes.',
      });
    } else {
      toast('Action rejected', { description: 'Nothing was changed. The decision is in the audit trail.' });
    }
  };

  const send = (text: string) => {
    if (isThinking) return;
    sendMessage(text);
  };

  return (
    <div className="animate-fade-up">
      <header className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="eyebrow mb-2.5 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Nexora Copilot · Demo workspace
          </div>
          <h1 className="text-balance text-[28px] font-semibold leading-[1.08] tracking-[-0.045em] text-ink sm:text-[34px]">
            Your business, in conversation.
          </h1>
          <p className="mt-2.5 max-w-2xl text-[13.5px] leading-relaxed text-muted">
            Ask questions across sales, inventory, people and finance. Nexora reads your permitted data, explains what matters, and prepares sensitive actions for your approval.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral" className="h-8 gap-1.5 px-3">
            <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" /> Permission-aware
          </Badge>
          <Badge tone="neutral" className="h-8 gap-1.5 px-3">
            <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" /> Human-approved actions
          </Badge>
        </div>
      </header>

      <div className="surface-card grid h-[calc(100dvh-15.5rem)] min-h-[620px] grid-cols-1 overflow-hidden lg:grid-cols-[246px_minmax(0,1fr)] xl:grid-cols-[246px_minmax(0,1fr)_278px]">
        {/* Conversation history */}
        <aside className="hidden min-h-0 flex-col border-r border-line bg-surface-2/60 lg:flex">
          <div className="p-3">
            <Button variant="secondary" className="w-full justify-between" onClick={newChat}>
              <span className="flex items-center gap-2">
                <MessageSquarePlus className="h-4 w-4" aria-hidden="true" /> New conversation
              </span>
              <Plus className="h-3.5 w-3.5 text-faint" aria-hidden="true" />
            </Button>
          </div>
          <div className="flex-1 overflow-y-auto px-3 pb-3">
            <p className="eyebrow px-2 pb-2 pt-2">Recent threads</p>
            <div className="space-y-0.5">
              {conversations.map((conversation) => {
                const selected = conversation.id === activeId;
                return (
                  <div
                    key={conversation.id}
                    className={cn(
                      'group flex items-center gap-2 rounded-xl px-2.5 py-2.5 transition-colors',
                      selected ? 'bg-surface shadow-[0_1px_2px_rgba(16,24,47,0.06)] ring-1 ring-line' : 'hover:bg-surface/70',
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => selectChat(conversation.id)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                    >
                      <span
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg',
                          selected ? 'bg-accent-soft text-accent' : 'bg-surface-3 text-muted',
                        )}
                      >
                        {conversation.messages.length === 0 ? (
                          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className={cn('block truncate text-[12.5px] font-medium', selected ? 'text-ink' : 'text-ink-2')}>
                          {conversation.title}
                        </span>
                        <span className="mt-0.5 block truncate font-mono text-[9.5px] text-faint">
                          {conversation.updatedAt} · {conversation.messages.length} messages
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${conversation.title}`}
                      onClick={() => deleteChat(conversation.id)}
                      className="rounded-md p-1 text-faint opacity-0 transition-all hover:bg-danger-bg hover:text-danger focus-visible:opacity-100 group-hover:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
          <div className="border-t border-line p-4">
            <div className="flex items-start gap-2.5 rounded-xl bg-surface p-3 ring-1 ring-line">
              <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-lime/60 text-lime-ink">
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-[11.5px] font-semibold text-ink">Bring your own agent</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                  The interface is provider-independent. Connect any LLM through the NestJS agent backend.
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Chat */}
        <section className="flex min-h-0 min-w-0 flex-col" aria-label="AI conversation">
          <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line px-4 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <AIOrb size="sm" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold leading-tight text-ink">Nexora Copilot</p>
                <p className="flex items-center gap-1.5 font-mono text-[9.5px] uppercase tracking-[0.08em] text-muted">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" /> Online · demo responses
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMobileHistory((open) => !open)}
                className="rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-muted hover:bg-surface-3 lg:hidden"
              >
                History
              </button>
              <IconButton label="Start a new conversation" onClick={newChat} className="lg:hidden">
                <Plus className="h-4 w-4" />
              </IconButton>
              <Badge tone="neutral" className="hidden font-mono sm:inline-flex">
                {org.name}
              </Badge>
            </div>
          </div>

          {mobileHistory ? (
            <div className="border-b border-line bg-surface-2 p-2 lg:hidden">
              {conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  type="button"
                  onClick={() => {
                    selectChat(conversation.id);
                    setMobileHistory(false);
                  }}
                  className={cn(
                    'flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-[12.5px]',
                    conversation.id === activeId ? 'bg-surface font-medium text-ink' : 'text-muted',
                  )}
                >
                  {conversation.title}
                  <span className="font-mono text-[9.5px] text-faint">{conversation.updatedAt}</span>
                </button>
              ))}
            </div>
          ) : null}

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
            {!active || active.messages.length === 0 ? (
              <div className="mx-auto flex h-full max-w-[680px] flex-col justify-center py-4">
                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
                  <div className="mb-4 flex items-center gap-3">
                    <AIOrb size="lg" />
                    <div>
                      <p className="eyebrow mb-1">Wednesday, 17 December</p>
                      <h2 className="text-[24px] font-semibold leading-tight tracking-[-0.04em] text-ink sm:text-[28px]">
                        {greeting()}, {user.name.split(' ')[0]}.
                        <br />
                        <span className="text-muted">What should we tackle together?</span>
                      </h2>
                    </div>
                  </div>
                  <p className="mb-5 max-w-xl text-[13px] leading-relaxed text-muted">
                    I can see across {org.name}’s connected modules. Start with a question below, or ask in your own words.
                  </p>
                </motion.div>
                <AIPromptCards onPrompt={send} />
                <p className="mt-4 flex items-center gap-1.5 font-mono text-[10px] text-faint">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Answers use the demo dataset and your Organization Admin scope. No LLM API key is exposed to this app.
                </p>
              </div>
            ) : (
              <div className="mx-auto max-w-[800px] space-y-5">
                {active.messages.map((message) => (
                  <AIMessageView
                    key={message.id}
                    message={message}
                    onPrompt={send}
                    onDecision={handleDecision}
                  />
                ))}
                <AnimatePresence>{isThinking ? <AIThinkingIndicator tool={thinkingTool} /> : null}</AnimatePresence>
              </div>
            )}
          </div>

          <div className="shrink-0 border-t border-line bg-surface-2/50 px-3 pb-3 pt-3 sm:px-5 sm:pb-4">
            <div className="mx-auto max-w-[800px]">
              <AIComposer onSend={send} disabled={isThinking} />
              <p className="mt-2 text-center font-mono text-[9.5px] text-faint">
                Nexora AI can make mistakes. Review figures and action previews before approving.
              </p>
            </div>
          </div>
        </section>

        {/* Context rail */}
        <aside className="hidden min-h-0 flex-col overflow-y-auto border-l border-line bg-surface-2/40 xl:flex">
          <div className="border-b border-line p-5">
            <p className="eyebrow mb-3">Working context</p>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-nav font-mono text-[12px] font-semibold text-lime">
                NI
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-ink">{org.name}</p>
                <p className="truncate text-[11px] text-muted">{org.industry}</p>
              </div>
            </div>
            <dl className="mt-4 space-y-2.5 rounded-xl border border-line bg-surface p-3.5 text-[11.5px]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Signed in as</dt>
                <dd className="truncate font-medium text-ink">{user.name}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Access scope</dt>
                <dd className="font-medium text-ink">{user.role}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Data source</dt>
                <dd className="flex items-center gap-1.5 font-medium text-warning">
                  <span className="h-1.5 w-1.5 rounded-full bg-warning" /> Demo dataset
                </dd>
              </div>
            </dl>
          </div>

          <div className="border-b border-line p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="eyebrow">Connected tools</p>
              <span className="font-mono text-[10px] text-faint">{CONNECTED_TOOLS.length}</span>
            </div>
            <ul className="space-y-1">
              {CONNECTED_TOOLS.map((tool) => (
                <li
                  key={tool.name}
                  className={cn(
                    'flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-[11.5px]',
                    thinkingTool === tool.name ? 'bg-accent-soft font-medium text-accent' : 'text-ink-2',
                  )}
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <ChevronRight className="h-3 w-3 shrink-0 text-faint" aria-hidden="true" />
                    <span className="truncate">{tool.label}</span>
                  </span>
                  {tool.write ? (
                    <span className="shrink-0 rounded-full bg-warning-bg px-1.5 py-0.5 font-mono text-[8.5px] uppercase tracking-wider text-warning">
                      approval
                    </span>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>

          <div className="border-b border-line p-5">
            <p className="eyebrow mb-3">Human in the loop</p>
            <div className="rounded-xl border border-line bg-surface p-3.5">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                <p className="text-[11.5px] leading-relaxed text-muted">
                  Write actions are proposed first. Nothing is created, reserved or sent until a permitted user approves, and the backend re-checks authorization.
                </p>
              </div>
            </div>
          </div>

          <div className="p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="eyebrow">Activity trail</p>
              <Clock3 className="h-3.5 w-3.5 text-faint" aria-hidden="true" />
            </div>
            {auditLog.length === 0 ? (
              <p className="rounded-xl border border-dashed border-line px-3.5 py-4 text-[11.5px] leading-relaxed text-muted">
                No actions yet. Approve or reject an action preview and it will be recorded here.
              </p>
            ) : (
              <ol className="space-y-3">
                {auditLog.map((entry) => (
                  <li key={entry.id} className="flex gap-2.5">
                    <span
                      className={cn(
                        'mt-1 h-1.5 w-1.5 shrink-0 rounded-full',
                        entry.decision === 'approved' ? 'bg-success' : 'bg-danger',
                      )}
                    />
                    <div className="min-w-0">
                      <p className="text-[11.5px] font-medium leading-snug text-ink">{entry.title}</p>
                      <p className="mt-0.5 font-mono text-[9.5px] text-faint">
                        {entry.decision} by {entry.actor} · {entry.time}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
            <Link
              to="/settings?tab=security"
              className="mt-4 inline-flex items-center gap-1 text-[11.5px] font-medium text-accent hover:underline"
            >
              Permission settings <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
