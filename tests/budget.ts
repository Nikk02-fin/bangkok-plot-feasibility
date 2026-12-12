// The compute() budget from the plan's Global Constraints: 8 ms on the candidate's laptop. That strict check
// runs locally. Shared CI runners are slower and noisy, so CI fails only at 4 times the budget, as a guard
// against a regression of that size (the polyclip-ts version of the geometry took 118 ms).
export const BUDGET_MS = 8;
export const CI_FACTOR = 4;
export const budgetMs = (): number => (process.env.CI ? BUDGET_MS * CI_FACTOR : BUDGET_MS);

/** Plan M4 Check: the envelope reaches the 3D layer within 100 ms of an input. Same 4x rule in CI, where
 *  WebGL runs in software at about 5 fps and one frame alone is 200 ms. */
export const LATENCY_MS = 100;
export const latencyBudgetMs = (): number => (process.env.CI ? LATENCY_MS * CI_FACTOR : LATENCY_MS);
