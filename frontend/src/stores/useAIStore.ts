import { create } from 'zustand';
import { useAuthStore } from '@/stores/useAuthStore';
import { uid } from '@/lib/utils';
import { generateAssistantReply, inferTool } from '@/features/ai/engine';
import type { AIConversation, AIMessage, AuditEntry, AIToolName } from '@/features/ai/types';

interface AIState {
  conversations: AIConversation[];
  activeId: string;
  isThinking: boolean;
  thinkingTool: AIToolName | null;
  auditLog: AuditEntry[];
  newChat: () => void;
  selectChat: (id: string) => void;
  deleteChat: (id: string) => void;
  sendMessage: (text: string) => void;
  decideAction: (messageId: string, blockId: string, decision: 'approved' | 'rejected') => void;
}

function seedConversations(): AIConversation[] {
  const revenue = generateAssistantReply('Show this month’s revenue');
  const lowStock = generateAssistantReply('Which products are below reorder level?');
  return [
    {
      id: 'conv-review',
      title: 'December performance review',
      updatedAt: '09:42',
      messages: [
        { id: 'seed-u1', role: 'user', text: 'Show this month’s revenue', createdAt: '09:41' },
        { id: 'seed-a1', role: 'assistant', blocks: revenue.blocks, createdAt: '09:42' },
      ],
    },
    {
      id: 'conv-stock',
      title: 'Low stock follow-up',
      updatedAt: 'Yesterday',
      messages: [
        { id: 'seed-u2', role: 'user', text: 'Which products are below reorder level?', createdAt: 'Yesterday' },
        { id: 'seed-a2', role: 'assistant', blocks: lowStock.blocks, createdAt: 'Yesterday' },
      ],
    },
    { id: 'conv-welcome', title: 'New conversation', updatedAt: 'Now', messages: [] },
  ];
}

export const useAIStore = create<AIState>((set, get) => ({
  conversations: seedConversations(),
  activeId: 'conv-welcome',
  isThinking: false,
  thinkingTool: null,
  auditLog: [],

  newChat: () => {
    const current = get().conversations.find((c) => c.id === get().activeId);
    if (current && current.messages.length === 0) return;
    const conversation: AIConversation = {
      id: uid('conv'),
      title: 'New conversation',
      updatedAt: 'Now',
      messages: [],
    };
    set((state) => ({ conversations: [conversation, ...state.conversations], activeId: conversation.id }));
  },

  selectChat: (id) => set({ activeId: id }),

  deleteChat: (id) =>
    set((state) => {
      const remaining = state.conversations.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fresh: AIConversation = { id: uid('conv'), title: 'New conversation', updatedAt: 'Now', messages: [] };
        return { conversations: [fresh], activeId: fresh.id };
      }
      return {
        conversations: remaining,
        activeId: state.activeId === id ? remaining[0].id : state.activeId,
      };
    }),

  sendMessage: (raw) => {
    const text = raw.trim();
    if (!text || get().isThinking) return;
    const { activeId } = get();
    const conversation = get().conversations.find((c) => c.id === activeId);
    if (!conversation) return;

    const userMessage: AIMessage = { id: uid('msg'), role: 'user', text, createdAt: 'Now' };
    set((state) => ({
      conversations: state.conversations.map((c) =>
        c.id === activeId
          ? {
              ...c,
              title: c.messages.length === 0 ? (text.length > 42 ? `${text.slice(0, 42)}…` : text) : c.title,
              updatedAt: 'Now',
              messages: [...c.messages, userMessage],
            }
          : c,
      ),
      isThinking: true,
      thinkingTool: inferTool(text),
    }));

    // Simulates the latency of a streaming agent call. Replace with the
    // Socket.IO / SSE stream from the NestJS AI backend in production.
    window.setTimeout(() => {
      const reply = generateAssistantReply(text);
      const assistantMessage: AIMessage = {
        id: uid('msg'),
        role: 'assistant',
        blocks: reply.blocks,
        createdAt: 'Now',
      };
      set((state) => ({
        conversations: state.conversations.map((c) =>
          c.id === activeId ? { ...c, messages: [...c.messages, assistantMessage], updatedAt: 'Now' } : c,
        ),
        isThinking: false,
        thinkingTool: null,
      }));
    }, 1050);
  },

  decideAction: (messageId, blockId, decision) => {
    const state = get();
    const conversation = state.conversations.find((c) => c.id === state.activeId);
    const message = conversation?.messages.find((m) => m.id === messageId);
    const action = message?.blocks?.find((b) => b.type === 'action' && b.id === blockId);
    if (!action || action.type !== 'action' || action.status !== 'pending') return;

    const result =
      decision === 'rejected'
        ? 'Action rejected. No data was changed.'
        : action.tool === 'create_sales_order_draft'
          ? 'Draft sales order SO-10483 was created for Harbor Foods and assigned to Sofia Ramirez. Stock has not been reserved.'
          : 'Requisition REQ-2048 was created in draft and assigned to Diego Alvarez. No supplier has been contacted yet.';
    const audit: AuditEntry = {
      id: uid('aud'),
      tool: action.tool,
      title: action.title,
      decision,
      actor: useAuthStore.getState().user.name,
      time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
    };

    set({
      conversations: state.conversations.map((c) =>
        c.id !== state.activeId
          ? c
          : {
              ...c,
              messages: c.messages.map((m) =>
                m.id !== messageId
                  ? m
                  : {
                      ...m,
                      blocks: m.blocks?.map((b) =>
                        b.type === 'action' && b.id === blockId
                          ? {
                              ...b,
                              status: decision === 'approved' ? ('executed' as const) : ('rejected' as const),
                              result,
                            }
                          : b,
                      ),
                    },
              ),
            },
      ),
      auditLog: [audit, ...state.auditLog],
    });
  },
}));
