import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Link, useLocation } from 'react-router-dom';
import { ArrowUpRight, Maximize2, Plus, Sparkles, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge, IconButton } from '@/components/ui/primitives';
import { AIComposer, AIMessageView, AIOrb, AIThinkingIndicator } from '@/features/ai/components';
import { useProfile } from '../hooks/useEmployeeData';
import { useEmployeeAIStore } from './store';

const QUICK_PROMPTS = ['What is my leave balance?', 'Show my pending tasks.', 'Summarize my attendance this month.', 'Show upcoming company holidays.'];

function actionResultOf(activeId: string, messageId: string, blockId: string) {
  const conversation = useEmployeeAIStore.getState().conversations.find((item) => item.id === activeId);
  const message = conversation?.messages.find((item) => item.id === messageId);
  const block = message?.blocks?.find((item) => item.type === 'action' && item.id === blockId);
  return block && block.type === 'action' ? block : null;
}

export function EmployeeFloatingAI() {
  const location = useLocation();
  const { data: profile } = useProfile();
  const [panelOpen, setPanelOpen] = useState(false);
  const { conversations, activeId, isThinking, thinkingTool, sendMessage, decideAction, newChat } = useEmployeeAIStore();
  const scrollRef = useRef<HTMLDivElement>(null);

  const active = conversations.find((conversation) => conversation.id === activeId) ?? conversations[0];
  const hidden = location.pathname === '/employee/assistant';

  useEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTo({ top: node.scrollHeight, behavior: 'smooth' });
  }, [active?.messages.length, isThinking, panelOpen, activeId]);

  if (hidden) return null;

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

  const send = (text: string) => {
    if (!isThinking) sendMessage(text);
  };

  return (
    <>
      <AnimatePresence>
        {panelOpen ? (
          <motion.aside
            key="employee-ai-panel"
            role="dialog"
            aria-label="Nexora Employee Assistant"
            initial={{ opacity: 0, y: 24, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 18, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-3 bottom-3 top-16 z-[70] flex flex-col overflow-hidden rounded-[26px] border border-line bg-surface shadow-pop sm:inset-x-auto sm:bottom-5 sm:right-5 sm:top-auto sm:h-[min(720px,calc(100dvh-6.5rem))] sm:w-[430px]"
          >
            <header className="relative overflow-hidden bg-nav px-4 pb-4 pt-4 text-white">
              <div className="ink-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden="true" />
              <div className="pointer-events-none absolute -right-16 -top-20 h-48 w-48 rounded-full bg-accent/30 blur-3xl" aria-hidden="true" />
              <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <AIOrb size="sm" />
                  <div>
                    <p className="flex items-center gap-2 text-[14px] font-semibold leading-tight">
                      Employee Assistant
                      <Badge tone="dark" className="px-1.5 py-0 text-[9px] font-mono uppercase tracking-wider">
                        Demo
                      </Badge>
                    </p>
                    <p className="mt-1 flex items-center gap-1.5 text-[11px] text-nav-muted">
                      <span className="h-1.5 w-1.5 rounded-full bg-lime" /> {profile ? `${profile.name.split(' ')[0]} · personal scope` : 'Your records only'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-0.5">
                  <IconButton label="New conversation" variant="nav" onClick={newChat} className="h-8 w-8">
                    <Plus className="h-4 w-4" />
                  </IconButton>
                  <Link
                    to="/employee/assistant"
                    onClick={() => setPanelOpen(false)}
                    aria-label="Open full-page assistant"
                    title="Open full-page assistant"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-nav-muted transition-colors hover:bg-white/10 hover:text-white"
                  >
                    <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <IconButton label="Close assistant" variant="nav" onClick={() => setPanelOpen(false)} className="h-8 w-8">
                    <X className="h-4 w-4" />
                  </IconButton>
                </div>
              </div>
            </header>

            <div ref={scrollRef} className="flex-1 overflow-y-auto bg-surface-2/40 px-4 py-4">
              {!active || active.messages.length === 0 ? (
                <div className="flex h-full flex-col justify-center">
                  <div className="mb-4">
                    <span className="mb-4 inline-flex">
                      <AIOrb size="md" />
                    </span>
                    <h2 className="text-[21px] font-semibold leading-tight tracking-[-0.035em] text-ink">What can I take off your plate?</h2>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                      Ask about your leave, attendance, tasks or payroll. I prepare actions; you confirm them.
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => send(prompt)}
                        className="rounded-full border border-line bg-surface px-3 py-1.5 text-left text-[11.5px] font-medium text-ink-2 transition-colors hover:border-accent/30 hover:bg-accent-soft hover:text-accent"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {active.messages.map((message) => (
                    <AIMessageView key={message.id} message={message} onPrompt={send} onDecision={handleDecision} compact />
                  ))}
                  <AnimatePresence>{isThinking ? <AIThinkingIndicator tool={thinkingTool} /> : null}</AnimatePresence>
                </div>
              )}
            </div>

            <div className="shrink-0 border-t border-line bg-surface px-3 pb-3 pt-3">
              <AIComposer onSend={send} disabled={isThinking} autoFocus={panelOpen} placeholder="Ask about your workday…" />
              <p className="mt-2 flex items-center justify-center gap-1.5 font-mono text-[9px] text-faint">
                <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                Demo responses · actions require your approval
              </p>
            </div>
          </motion.aside>
        ) : null}
      </AnimatePresence>

      {!panelOpen ? (
        <motion.button
          type="button"
          onClick={() => setPanelOpen(true)}
          initial={{ opacity: 0, scale: 0.8, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ delay: 0.4, type: 'spring', stiffness: 300, damping: 22 }}
          aria-label="Open Nexora Employee Assistant"
          className="group fixed bottom-5 right-5 z-[60] flex items-center gap-2.5 rounded-full bg-nav py-2 pl-2 pr-4 text-white shadow-[0_18px_44px_-14px_rgba(11,17,34,0.65)] ring-1 ring-white/10 transition-all hover:-translate-y-0.5 hover:shadow-[0_22px_50px_-14px_rgba(11,17,34,0.75)] active:scale-95"
        >
          <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-lime text-[#0b1122]">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-nav bg-accent" aria-hidden="true" />
          </span>
          <span className="text-left">
            <span className="block text-[12.5px] font-semibold leading-tight">Ask Nexora</span>
            <span className="flex items-center gap-1 font-mono text-[9px] uppercase tracking-[0.1em] text-nav-muted">
              Employee AI <ArrowUpRight className="h-2.5 w-2.5 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
            </span>
          </span>
        </motion.button>
      ) : null}
    </>
  );
}
