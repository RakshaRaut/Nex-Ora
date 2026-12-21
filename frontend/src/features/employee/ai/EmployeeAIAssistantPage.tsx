import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bot,
  Check,
  ChevronRight,
  MessageSquarePlus,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { Badge, Button, IconButton } from '@/components/ui/primitives';
import {
  AIComposer,
  AIMessageView,
  AIOrb,
  AIThinkingIndicator,
} from '@/features/ai/components';
import { useProfile } from '../hooks/useEmployeeData';
import { EMPLOYEE_TOOLS } from './engine';
import { useEmployeeAIStore } from './store';

const SUGGESTED_PROMPTS = [
  { prompt: 'What is my leave balance?', hint: 'Annual, sick, casual and pending' },
  { prompt: 'Summarize my attendance this month.', hint: 'Present days, late arrivals and hours' },
  { prompt: 'Show my pending tasks.', hint: 'Open work and due dates' },
  { prompt: 'When is my next payroll date?', hint: 'Next pay day and latest payslip' },
  { prompt: 'Show upcoming company holidays.', hint: 'Office closures and dates' },
  { prompt: 'Summarize my recent announcements.', hint: 'Company news and policy updates' },
  { prompt: 'Help me apply for leave.', hint: 'Prepare a draft for your approval' },
];

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function actionResultOf(activeId: string, messageId: string, blockId: string) {
  const conversation = useEmployeeAIStore.getState().conversations.find((item) => item.id === activeId);
  const message = conversation?.messages.find((item) => item.id === messageId);
  const block = message?.blocks?.find((item) => item.type === 'action' && item.id === blockId);
  return block && block.type === 'action' ? block : null;
}

export function EmployeeAIAssistantPage() {
  const { data: profile } = useProfile();
  const {
    conversations,
    activeId,
    isThinking,
    thinkingTool,
    newChat,
    selectChat,
    deleteChat,
    sendMessage,
    decideAction,
  } = useEmployeeAIStore();
  const [mobileHistory, setMobileHistory] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const active = useMemo(
    () => conversations.find((conversation) => conversation.id === activeId) ?? conversations[0],
    [conversations, activeId],
  );

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' });
  }, [active?.messages.length, isThinking, activeId]);

  const send = (text: string) => {
    if (isThinking) return;
    sendMessage(text);
  };

  const handleDecision = async (messageId: string, blockId: string, decision: 'approved' | 'rejected') => {
    const currentActiveId = activeId;
    await decideAction(messageId, blockId, decision);
    const result = actionResultOf(currentActiveId, messageId, blockId);
    if (decision === 'approved' && result?.status === 'executed') {
      toast.success('Action completed', { description: result.result });
    } else if (decision === 'approved') {
      toast.error('Action not completed', { description: result?.result ?? 'The server rejected this action.' });
    } else {
      toast('Action rejected', { description: 'Nothing was changed.' });
    }
  };

  const firstName = profile?.name.split(' ')[0] ?? 'there';

  return (
    <div className="animate-fade-up">
      <header className="mb-5 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <div className="eyebrow mb-2.5 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Nexora Copilot · Employee assistant
          </div>
          <h1 className="text-balance text-[28px] font-semibold leading-[1.08] tracking-[-0.045em] text-ink sm:text-[34px]">
            Your workday, in conversation.
          </h1>
          <p className="mt-2.5 max-w-2xl text-[13.5px] leading-relaxed text-muted">
            Ask about your own attendance, leave, payroll and tasks. Nexora AI reads only your permitted data and prepares sensitive actions for your approval.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="neutral" className="h-8 gap-1.5 px-3">
            <ShieldCheck className="h-3.5 w-3.5 text-success" aria-hidden="true" /> Personal data only
          </Badge>
          <Badge tone="neutral" className="h-8 gap-1.5 px-3">
            <Check className="h-3.5 w-3.5 text-success" aria-hidden="true" /> You confirm actions
          </Badge>
        </div>
      </header>

      <div className="surface-card grid h-[calc(100dvh-15.5rem)] min-h-[620px] grid-cols-1 overflow-hidden lg:grid-cols-[246px_minmax(0,1fr)] xl:grid-cols-[246px_minmax(0,1fr)_278px]">
        {/* History */}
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
                    <button type="button" onClick={() => selectChat(conversation.id)} className="flex min-w-0 flex-1 items-center gap-2.5 text-left">
                      <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-lg', selected ? 'bg-accent-soft text-accent' : 'bg-surface-3 text-muted')}>
                        {conversation.messages.length === 0 ? <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> : <Bot className="h-3.5 w-3.5" aria-hidden="true" />}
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
                <p className="text-[11.5px] font-semibold text-ink">Restricted toolset</p>
                <p className="mt-0.5 text-[11px] leading-relaxed text-muted">
                  The assistant can read only your records and cannot change salary, employment or approval decisions.
                </p>
              </div>
            </div>
          </div>
        </aside>

        {/* Chat */}
        <section className="flex min-h-0 min-w-0 flex-col" aria-label="Employee AI conversation">
          <div className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line px-4 sm:px-5">
            <div className="flex min-w-0 items-center gap-2.5">
              <AIOrb size="sm" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold leading-tight text-ink">Nexora Employee Assistant</p>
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
                {profile?.id ?? 'Employee'}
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
                      <p className="eyebrow mb-1">Employee self-service</p>
                      <h2 className="text-[24px] font-semibold leading-tight tracking-[-0.04em] text-ink sm:text-[28px]">
                        {greeting()}, {firstName}.
                        <br />
                        <span className="text-muted">What do you need help with?</span>
                      </h2>
                    </div>
                  </div>
                  <p className="mb-5 max-w-xl text-[13px] leading-relaxed text-muted">
                    I can see your own attendance, leave, payroll and tasks. Start with one of the prompts below.
                  </p>
                </motion.div>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {SUGGESTED_PROMPTS.map(({ prompt, hint }, index) => (
                    <motion.button
                      key={prompt}
                      type="button"
                      onClick={() => send(prompt)}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.04 * index, duration: 0.35 }}
                      className="group flex items-start justify-between gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left transition-all hover:-translate-y-0.5 hover:border-accent/25 hover:shadow-card"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block text-[12.5px] font-medium leading-snug text-ink">{prompt}</span>
                        <span className="mt-0.5 block text-[11.5px] text-muted">{hint}</span>
                      </span>
                      <ChevronRight className="mt-1 h-3.5 w-3.5 shrink-0 text-faint transition-all group-hover:translate-x-0.5 group-hover:text-accent" aria-hidden="true" />
                    </motion.button>
                  ))}
                </div>
                <p className="mt-4 flex items-center gap-1.5 font-mono text-[10px] text-faint">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Answers use your demo records only. No other employee data is visible.
                </p>
              </div>
            ) : (
              <div className="mx-auto max-w-[800px] space-y-5">
                {active.messages.map((message) => (
                  <AIMessageView key={message.id} message={message} onPrompt={send} onDecision={handleDecision} />
                ))}
                <AnimatePresence>{isThinking ? <AIThinkingIndicator tool={thinkingTool} /> : null}</AnimatePresence>
              </div>
            )}
          </div>

          <div className="shrink-0 border-t border-line bg-surface-2/50 px-3 pb-3 pt-3 sm:px-5 sm:pb-4">
            <div className="mx-auto max-w-[800px]">
              <AIComposer onSend={send} disabled={isThinking} placeholder="Ask about your leave, attendance, tasks or payroll…" />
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
            <dl className="space-y-2.5 rounded-xl border border-line bg-surface p-3.5 text-[11.5px]">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Signed in as</dt>
                <dd className="truncate font-medium text-ink">{profile?.name ?? '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Employee ID</dt>
                <dd className="font-mono font-medium text-ink">{profile?.id ?? '—'}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Access scope</dt>
                <dd className="font-medium text-ink">Self-service only</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Data source</dt>
                <dd className="flex items-center gap-1.5 font-medium text-warning">
                  <span className="h-1.5 w-1.5 rounded-full bg-warning" /> Your records
                </dd>
              </div>
            </dl>
          </div>

          <div className="border-b border-line p-5">
            <div className="mb-3 flex items-center justify-between">
              <p className="eyebrow">Connected tools</p>
              <span className="font-mono text-[10px] text-faint">{EMPLOYEE_TOOLS.length}</span>
            </div>
            <ul className="space-y-1">
              {EMPLOYEE_TOOLS.map((tool) => (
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

          <div className="p-5">
            <p className="eyebrow mb-3">Guardrails</p>
            <ul className="space-y-2.5 rounded-xl border border-line bg-surface p-3.5 text-[11.5px] leading-relaxed text-muted">
              <li>Reads only your own records.</li>
              <li>Cannot approve leave or change employment details.</li>
              <li>Cannot change salary or payroll figures.</li>
              <li>Write actions run only after you confirm and the server validates.</li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}

