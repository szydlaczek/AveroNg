import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

export type AvConfirmDialogPosition =
  | 'center'
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'topleft'
  | 'topright'
  | 'bottomleft'
  | 'bottomright';
export type AvConfirmationRejectReason = 'reject' | 'dismiss';

export interface AvConfirmation {
  key?: string;
  target?: HTMLElement;
  header?: string;
  message: string;
  icon?: string;
  position?: AvConfirmDialogPosition;
  acceptLabel?: string;
  rejectLabel?: string;
  severity?: 'primary' | 'danger';
  accept?: () => void;
  reject?: (reason: AvConfirmationRejectReason) => void;
}

/** Provide locally to scope confirmation requests to a page or feature. */
@Injectable({ providedIn: 'root' })
export class AvConfirmationService {
  private readonly requests = new Subject<AvConfirmation>();
  private readonly closures = new Subject<string | undefined>();
  readonly confirmations = this.requests.asObservable();
  readonly closeRequests = this.closures.asObservable();

  confirm(confirmation: AvConfirmation): void {
    this.requests.next(confirmation);
  }

  /** Close a matching dialog without running an action callback. */
  close(key?: string): void {
    this.closures.next(key);
  }
}
