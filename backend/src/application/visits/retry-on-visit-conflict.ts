import { VisitChangedConcurrentlyError } from "../../domain/visits/visit.js";

// The offline queue treats a 409 as a permanent rejection, so a lost optimistic-lock race
// is re-run here: each attempt must re-read the visit and re-validate it.
export async function retryOnVisitConflict<T>(attempt: () => Promise<T>, maxAttempts = 3): Promise<T> {
  for (let tried = 1; ; tried += 1) {
    try {
      return await attempt();
    } catch (error) {
      if (!(error instanceof VisitChangedConcurrentlyError) || tried >= maxAttempts) throw error;
    }
  }
}
