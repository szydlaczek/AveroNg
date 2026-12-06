import { Injectable } from '@angular/core';

/** Application-scoped IDs restart for each SSR request and its hydrated client. */
@Injectable({ providedIn: 'root' })
export class AvIdGenerator {
  private readonly counters = new Map<string, number>();

  next(prefix: string): string {
    const index = this.counters.get(prefix) ?? 0;
    this.counters.set(prefix, index + 1);
    return `${prefix}-${index}`;
  }
}
