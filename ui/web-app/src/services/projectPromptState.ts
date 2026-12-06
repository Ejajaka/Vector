/**
 * Prompt-mode state is part of the project, not the device. The local storage
 * keys stay as an instant cache; `project_memory` makes the draft and the
 * revised prompt follow the account across web and desktop.
 */

import { loadProjectMemory, saveProjectMemory } from './projectMemory.ts';

export interface PromptDraftState {
  text: string;
  submitted: string;
  answers: Record<string, string>;
  confirmed: Record<string, boolean>;
  activeId: string;
  updatedAt?: string;
}

export interface RevisedPromptState {
  prompt: string;
  updatedAt: string;
  risk?: number;
  elements?: number;
  pages?: number;
}

const DRAFT_KEY = 'prompt_draft_v1';
const REVISED_KEY = 'revised_prompt_v1';

export async function loadProjectPromptState(
  projectId: string,
): Promise<{ draft: PromptDraftState | null; revised: RevisedPromptState | null }> {
  try {
    const [draft, revised] = await Promise.all([
      loadProjectMemory<PromptDraftState | null>(projectId, DRAFT_KEY, null),
      loadProjectMemory<RevisedPromptState | null>(projectId, REVISED_KEY, null),
    ]);
    return { draft, revised };
  } catch {
    return { draft: null, revised: null };
  }
}

export async function saveProjectPromptDraft(
  projectId: string,
  draft: PromptDraftState,
): Promise<void> {
  try {
    await saveProjectMemory(projectId, DRAFT_KEY, draft);
  } catch {
    // Offline: local storage still has the draft; the next edit retries.
  }
}

export async function saveProjectRevisedPrompt(
  projectId: string,
  revised: RevisedPromptState,
): Promise<void> {
  try {
    await saveProjectMemory(projectId, REVISED_KEY, revised);
  } catch {
    // Offline: local storage still has the prompt; the next edit retries.
  }
}
