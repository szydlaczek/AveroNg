import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';
import type { AvMessageSeverity } from 'avero-ui/message';

export interface AvToastMessage {
  key?: string;
  severity?: AvMessageSeverity;
  summary?: string;
  detail?: string;
  life?: number;
  sticky?: boolean;
  closable?: boolean;
  data?: unknown;
}
export type AvToastEvent =
  { type: 'add'; messages: readonly AvToastMessage[] } | { type: 'clear'; key?: string };

/** Provide at application level or at a shared parent of the outlet and its callers. */
@Injectable({ providedIn: 'root' })
export class AvToastService {
  private readonly events = new Subject<AvToastEvent>();
  readonly events$ = this.events.asObservable();
  add(message: AvToastMessage): void {
    this.addAll([message]);
  }
  addAll(messages: readonly AvToastMessage[]): void {
    this.events.next({ type: 'add', messages: messages.map((message) => ({ ...message })) });
  }
  /** Omit key to clear all outlets; pass '' for the unkeyed outlet only. */
  clear(key?: string): void {
    this.events.next({ type: 'clear', key });
  }
}
