const WINDOW_MS = 15 * 60 * 1000;
const MAX_PAIR_FAILURES = 5;
const MAX_IP_FAILURES = 30;
const EMAIL_BACKOFF_THRESHOLD = 10;
const EMAIL_BACKOFF_CAP_SECONDS = 60;
const MAX_KEYS = 10000;

export type LoginAttemptKey = { ip: string; email: string };
export type LoginCheck = { allowed: boolean; retryAfterSeconds?: number };

type Failures = { count: number; firstAt: number; lastAt: number };

export class LoginRateLimiter {
  private readonly byPair = new Map<string, Failures>();
  private readonly byIp = new Map<string, Failures>();
  private readonly byEmail = new Map<string, Failures>();

  get size(): number {
    return Math.max(this.byPair.size, this.byIp.size, this.byEmail.size);
  }

  check(key: LoginAttemptKey, now = Date.now()): LoginCheck {
    const email = normalize(key.email);
    const waits = [
      this.windowWait(this.byPair, pairKey(key), MAX_PAIR_FAILURES, now),
      this.windowWait(this.byIp, key.ip, MAX_IP_FAILURES, now),
      this.emailWait(email, now),
    ];
    const wait = Math.max(...waits);
    return wait > 0 ? { allowed: false, retryAfterSeconds: Math.ceil(wait / 1000) } : { allowed: true };
  }

  registerFailure(key: LoginAttemptKey, now = Date.now()): void {
    const email = normalize(key.email);
    this.increment(this.byPair, pairKey(key), now);
    this.increment(this.byIp, key.ip, now);
    this.increment(this.byEmail, email, now);
  }

  registerSuccess(key: LoginAttemptKey): void {
    this.byPair.delete(pairKey(key));
    this.byEmail.delete(normalize(key.email));
  }

  private windowWait(map: Map<string, Failures>, id: string, limit: number, now: number): number {
    const entry = this.live(map, id, now);
    if (!entry || entry.count < limit) return 0;
    return Math.max(0, entry.firstAt + WINDOW_MS - now);
  }

  // Exponential backoff only: an email is never locked, so a third party cannot lock out the owner.
  private emailWait(email: string, now: number): number {
    const entry = this.live(this.byEmail, email, now);
    if (!entry || entry.count < EMAIL_BACKOFF_THRESHOLD) return 0;
    const seconds = Math.min(EMAIL_BACKOFF_CAP_SECONDS, 2 ** (entry.count - EMAIL_BACKOFF_THRESHOLD));
    return Math.max(0, entry.lastAt + seconds * 1000 - now);
  }

  private live(map: Map<string, Failures>, id: string, now: number): Failures | undefined {
    const entry = map.get(id);
    if (entry && now - entry.firstAt >= WINDOW_MS) {
      map.delete(id);
      return undefined;
    }
    return entry;
  }

  private increment(map: Map<string, Failures>, id: string, now: number): void {
    const current = this.live(map, id, now);
    map.delete(id);
    map.set(id, { count: (current?.count ?? 0) + 1, firstAt: current?.firstAt ?? now, lastAt: now });
    this.prune(map, now);
  }

  private prune(map: Map<string, Failures>, now: number): void {
    if (map.size <= MAX_KEYS) return;
    for (const [id, entry] of map) {
      if (map.size <= MAX_KEYS && now - entry.firstAt < WINDOW_MS) break;
      map.delete(id);
    }
  }
}

function normalize(email: string): string {
  return email.trim().toLowerCase();
}

function pairKey(key: LoginAttemptKey): string {
  return `${key.ip}\n${normalize(key.email)}`;
}
