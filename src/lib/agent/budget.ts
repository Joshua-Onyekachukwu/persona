export type RunBudget = { maxSteps: number; maxTokens: number; maxMs: number };

// One run stops at a step, token or time budget. The limits are checked before
// and after each unit of work, so a loop cannot run forever.
export const defaultRunBudget: RunBudget = {
  maxSteps: 20,
  maxTokens: 40_000,
  maxMs: 5 * 60 * 1000,
};

export type BudgetState = {
  steps: number;
  tokens: number;
  startedAt: number;
  budget: RunBudget;
};

export type BudgetCheck = { ok: boolean; exceeded?: 'steps' | 'tokens' | 'time'; reason?: string };

export function createBudget(
  overrides: Partial<RunBudget> = {},
  startedAt = Date.now(),
  used: { steps?: number; tokens?: number } = {},
): BudgetState {
  return {
    steps: used.steps ?? 0,
    tokens: used.tokens ?? 0,
    startedAt,
    budget: { ...defaultRunBudget, ...overrides },
  };
}

export function checkBudget(state: BudgetState, now = Date.now()): BudgetCheck {
  const { budget } = state;
  if (state.steps > budget.maxSteps) {
    return { ok: false, exceeded: 'steps', reason: `Step limit reached (${budget.maxSteps}).` };
  }
  if (state.tokens > budget.maxTokens) {
    return { ok: false, exceeded: 'tokens', reason: `Token limit reached (${budget.maxTokens}).` };
  }
  if (now - state.startedAt > budget.maxMs) {
    return { ok: false, exceeded: 'time', reason: `Time limit reached (${Math.round(budget.maxMs / 1000)}s).` };
  }
  return { ok: true };
}

export function spend(state: BudgetState, cost: { steps?: number; tokens?: number } = {}, now = Date.now()): BudgetCheck {
  state.steps += cost.steps ?? 0;
  state.tokens += cost.tokens ?? 0;
  return checkBudget(state, now);
}
