import type { Visit } from "../domain/visits/visit.js";
import { InMemoryVisitRepository } from "./in-memory-visit-repository.js";

export class RacingVisitRepository extends InMemoryVisitRepository {
  saveAttempts = 0;
  private racingWrites = 0;
  private concurrentChange: (visit: Visit) => Visit = (visit) => visit;

  race(writes: number, change: (visit: Visit) => Visit = (visit) => visit): this {
    this.racingWrites = writes;
    this.concurrentChange = change;
    this.saveAttempts = 0;
    return this;
  }

  override async save(visit: Visit): Promise<Visit> {
    this.saveAttempts += 1;
    if (this.racingWrites > 0) {
      this.racingWrites -= 1;
      const stored = await super.findById(visit.id);
      if (stored) await super.save(this.concurrentChange(stored));
    }
    return super.save(visit);
  }
}
