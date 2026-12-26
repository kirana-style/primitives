import { attribution } from "solid-js/attribution"

/**
 * Turns Solid's attribution on for a test and gives what turns it off. Its findings are the ones
 * that say what the graph does, never how fast the machine is: a memo that goes on working out
 * the value it already had is told whatever those runs cost and however long the test took, and
 * a scope's time in a window is not told at all.
 */
export const attributing = (): (() => void) =>
  attribution.enable({
    wastedRecompute: { minRuns: 5, ratio: 0.8, budgetMs: 0, windowMs: Infinity },
    hotTime: false,
  })
