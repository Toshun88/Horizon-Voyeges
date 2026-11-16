/**
 * Lightweight Circuit Breaker and Exponential Backoff Utility for Supplier APIs
 */

export interface CircuitBreakerOptions {
  failureThreshold?: number; // Failures before tripping
  resetTimeoutMs?: number;   // Time in open state before half-open test
  maxRetries?: number;       // Retries with exponential backoff
}

export class CircuitBreaker {
  private failureCount = 0;
  private state: 'CLOSED' | 'OPEN' | 'HALF_OPEN' = 'CLOSED';
  private nextAttempt = 0;
  private readonly failureThreshold: number;
  private readonly resetTimeoutMs: number;
  private readonly maxRetries: number;

  constructor(options: CircuitBreakerOptions = {}) {
    this.failureThreshold = options.failureThreshold || 5;
    this.resetTimeoutMs = options.resetTimeoutMs || 30000;
    this.maxRetries = options.maxRetries || 3;
  }

  async execute<T>(action: () => Promise<T>): Promise<T> {
    const now = Date.now();

    if (this.state === 'OPEN') {
      if (now > this.nextAttempt) {
        this.state = 'HALF_OPEN';
      } else {
        throw new Error('CircuitBreaker is OPEN. Downstream supplier temporarily unavailable.');
      }
    }

    let attempt = 0;
    let delay = 300;

    while (attempt <= this.maxRetries) {
      try {
        const result = await action();
        this.onSuccess();
        return result;
      } catch (err: any) {
        attempt++;
        if (attempt > this.maxRetries) {
          this.onFailure();
          throw err;
        }
        // Exponential backoff
        await new Promise((res) => setTimeout(res, delay));
        delay *= 2;
      }
    }

    throw new Error('Action failed after retries');
  }

  private onSuccess() {
    this.failureCount = 0;
    this.state = 'CLOSED';
  }

  private onFailure() {
    this.failureCount++;
    if (this.failureCount >= this.failureThreshold) {
      this.state = 'OPEN';
      this.nextAttempt = Date.now() + this.resetTimeoutMs;
      console.warn(`[CircuitBreaker] Breaker tripped to OPEN for ${this.resetTimeoutMs}ms`);
    }
  }

  getState() {
    return this.state;
  }
}
