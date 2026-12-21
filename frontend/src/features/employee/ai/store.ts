import { create } from 'zustand';
import { uid } from '@/lib/utils';
import { queryClient } from '@/app/query-client';
import { employeeKeys } from '../hooks/useEmployeeData';
import { employeeErrorMessage } from '../services/errors';
import { applyLeave } from '../services/leavesApi';
import { addTaskComment } from '../services/tasksApi';
import { generateEmployeeReply, inferEmployeeTool } from './engine';
import type { AIConversation, AIBlock, AIMessage, AIToolName } from '@/features/ai/types';
import type { LeaveType } from '../types';

interface EmployeeAIState {
  conversations: AIConversation[];
  activeId: string;
  isThinking: boolean;
  thinkingTool: AIToolName | null;
  newChat: () => void;
  selectChat: (id: string) => void;
  deleteChat: (id: string) => void;
  sendMessage: (text: string) => void;
  decideAction: (messageId: string, blockId: string, decision: 'approved' | 'rejected') => Promise<void>;
}

function seedConversations(): AIConversation[] {
  const welcome = generateEmployeeReply('What is my leave balance?');
  return [
    {
      id: 'emp-conv-leave',
      title: 'My leave balance',
      updatedAt: 'Yesterday',
      messages: [
        { id: 'emp-u1', role: 'user', text: 'What is my leave balance?', createdAt: 'Yesterday' },
        { id: 'emp-a1', role: 'assistant', blocks: welcome.blocks, createdAt: 'Yesterday' },
      ],
    },
    { id: 'emp-conv-new', title: 'New conversation', updatedAt: 'Now', messages: [] },
  ];
}

async function executeAction(block: Extract<AIBlock, { type: 'action' }>): Promise<string> {
  const payload = block.payload ?? {};
  if (block.tool === 'prepare_leave_request') {
    const request = await applyLeave({
      type: (payload.type as LeaveType) ?? 'Annual',
      startDate: String(payload.startDate ?? ''),
      endDate: String(payload.endDate ?? ''),
      reason: String(payload.reason ?? ''),
    });
    return `Leave request ${request.id} was submitted for ${request.days} working day(s). It is now pending manager review.`;
  }
  if (block.tool === 'create_task_comment') {
    await addTaskComment(String(payload.taskId ?? ''), String(payload.message ?? ''));
    return `Your comment was posted on task ${String(payload.taskId ?? '')}.`;
  }
  return 'No action was executed.';
}

export const useEmployeeAIStore = create<EmployeeAIState>((set, get) => ({
  conversations: seedConversations(),
  activeId: 'emp-conv-new',
  isThinking: false,
  thinkingTool: null,

  newChat: () => {
    const current = get().conversations.find((conversation) => conversation.id === get().activeId);
    if (current && current.messages.length === 0) return;
    const conversation: AIConversation = {
      id: uid('emp-conv'),
      title: 'New conversation',
      updatedAt: 'Now',
      messages: [],
    };
    set((state) => ({ conversations: [conversation, ...state.conversations], activeId: conversation.id }));
  },

  selectChat: (id) => set({ activeId: id }),

  deleteChat: (id) =>
    set((state) => {
      const remaining = state.conversations.filter((conversation) => conversation.id !== id);
      if (remaining.length === 0) {
        const fresh: AIConversation = { id: uid('emp-conv'), title: 'New conversation', updatedAt: 'Now', messages: [] };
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
    const conversation = get().conversations.find((item) => item.id === activeId);
    if (!conversation) return;

    const userMessage: AIMessage = { id: uid('msg'), role: 'user', text, createdAt: 'Now' };
    set((state) => ({
      conversations: state.conversations.map((item) =>
        item.id === activeId
          ? {
              ...item,
              title: item.messages.length === 0 ? (text.length > 42 ? `${text.slice(0, 42)}…` : text) : item.title,
              updatedAt: 'Now',
              messages: [...item.messages, userMessage],
            }
          : item,
      ),
      isThinking: true,
      thinkingTool: inferEmployeeTool(text),
    }));

    // Mirrors the latency of the NestJS streaming agent. Replace with the
    // employee-scoped tool endpoint when connected to the real backend.
    window.setTimeout(() => {
      const reply = generateEmployeeReply(text);
      const assistantMessage: AIMessage = { id: uid('msg'), role: 'assistant', blocks: reply.blocks, createdAt: 'Now' };
      set((state) => ({
        conversations: state.conversations.map((item) =>
          item.id === activeId ? { ...item, messages: [...item.messages, assistantMessage], updatedAt: 'Now' } : item,
        ),
        isThinking: false,
        thinkingTool: null,
      }));
    }, 900);
  },

  decideAction: async (messageId, blockId, decision) => {
    const state = get();
    const conversation = state.conversations.find((item) => item.id === state.activeId);
    const message = conversation?.messages.find((item) => item.id === messageId);
    const action = message?.blocks?.find((block) => block.type === 'action' && block.id === blockId);
    if (!action || action.type !== 'action' || action.status !== 'pending') return;

    let status: 'executed' | 'rejected' = decision === 'approved' ? 'executed' : 'rejected';
    let result = 'Action rejected. No data was changed.';

    if (decision === 'approved') {
      try {
        result = await executeAction(action);
        await queryClient.invalidateQueries({ queryKey: employeeKeys.all });
      } catch (error) {
        status = 'rejected';
        result = `The server did not accept this action: ${employeeErrorMessage(error)}`;
      }
    }

    const activeId = get().activeId;
    set((current) => ({
      conversations: current.conversations.map((item) =>
        item.id !== activeId
          ? item
          : {
              ...item,
              messages: item.messages.map((msg) =>
                msg.id !== messageId
                  ? msg
                  : {
                      ...msg,
                      blocks: msg.blocks?.map((block) =>
                        block.type === 'action' && block.id === blockId ? { ...block, status, result } : block,
                      ),
                    },
              ),
            },
      ),
    }));
  },
}));
