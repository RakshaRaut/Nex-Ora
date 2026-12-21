import { useAppStore } from '@/stores/useAppStore';
import { useAIStore } from '@/stores/useAIStore';

/** Opens the floating copilot and sends a prompt in a fresh conversation. */
export function askCopilot(prompt: string) {
  const ai = useAIStore.getState();
  ai.newChat();
  useAppStore.getState().setAiPanelOpen(true);
  ai.sendMessage(prompt);
}

/** Opens the floating copilot with an empty composer. */
export function openCopilot() {
  useAppStore.getState().setAiPanelOpen(true);
}
