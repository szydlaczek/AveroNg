import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  contentChild,
  DestroyRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
  ElementRef,
} from '@angular/core';
import { AvMessage } from '../message/message';
import { AvToastMessage, AvToastService } from './toast-service';

export type AvToastPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right'
  | 'center';
export interface AvToastCloseEvent {
  message: AvToastMessage;
  reason: 'close' | 'timeout' | 'clear';
}
interface Entry {
  id: number;
  message: AvToastMessage;
  close: () => void;
  origin: HTMLElement | null;
  remaining: number;
  started: number;
  timer?: ReturnType<typeof setTimeout>;
  pauses: Set<string>;
}
export interface AvToastTemplateContext {
  $implicit: AvToastMessage;
  closeFn: () => void;
}

@Component({
  selector: 'av-toast',
  standalone: true,
  imports: [AvMessage, NgTemplateOutlet],
  templateUrl: './toast.html',
  styleUrl: './toast.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvToast {
  readonly key = input('');
  readonly position = input<AvToastPosition>('top-right');
  readonly life = input(5000);
  readonly closeAriaLabel = input('Close notification');
  readonly onClose = output<AvToastCloseEvent>();
  private readonly service = inject(AvToastService);
  private readonly document = inject(DOCUMENT);
  private readonly destroy = inject(DestroyRef);
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  protected readonly entries = signal<readonly Entry[]>([]);
  protected readonly messageTemplate = contentChild<TemplateRef<AvToastTemplateContext>>('message');
  protected readonly headlessTemplate =
    contentChild<TemplateRef<AvToastTemplateContext>>('headless');
  private sequence = 0;
  constructor() {
    afterNextRender(() => {
      const subscription = this.service.events$.subscribe((event) => {
        if (event.type === 'clear') {
          if (event.key == null || event.key === this.key())
            for (const entry of [...this.entries()]) this.remove(entry, 'clear');
        } else {
          for (const message of event.messages) {
            if ((message.key ?? '') !== this.key()) continue;
            const duration = message.life ?? this.life();
            const entry: Entry = {
              id: this.sequence++,
              message,
              close: () => this.remove(entry, 'close'),
              origin: this.document.activeElement as HTMLElement | null,
              remaining: Number.isFinite(duration) ? Math.max(0, duration) : 5000,
              started: 0,
              pauses: new Set(),
            };
            this.entries.update((entries) => [...entries, entry]);
            this.start(entry);
          }
        }
      });
      this.destroy.onDestroy(() => subscription.unsubscribe());
    });
    afterRenderEffect(() => {
      const opened = this.entries().length > 0;
      const panel = this.panel()?.nativeElement;
      if (!panel?.showPopover) return;
      if (opened && !panel.matches(':popover-open')) panel.showPopover();
      else if (!opened && panel.matches(':popover-open')) panel.hidePopover();
    });
    this.destroy.onDestroy(() => {
      for (const entry of this.entries()) clearTimeout(entry.timer);
    });
  }
  protected pause(entry: Entry, reason: string): void {
    if (entry.pauses.has(reason)) return;
    if (!entry.pauses.size && entry.timer != null) {
      clearTimeout(entry.timer);
      entry.timer = undefined;
      entry.remaining = Math.max(0, entry.remaining - (Date.now() - entry.started));
    }
    entry.pauses.add(reason);
  }
  protected resume(entry: Entry, reason: string, event?: FocusEvent): void {
    if (event && (event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null))
      return;
    entry.pauses.delete(reason);
    if (!entry.pauses.size && entry.timer == null) this.start(entry);
  }
  private start(entry: Entry): void {
    if (entry.message.sticky) return;
    entry.started = Date.now();
    entry.timer = setTimeout(() => this.remove(entry, 'timeout'), entry.remaining);
  }
  private remove(entry: Entry, reason: AvToastCloseEvent['reason']): void {
    if (!this.entries().includes(entry)) return;
    clearTimeout(entry.timer);
    const card = this.panel()?.nativeElement.querySelector(`[data-toast-id="${entry.id}"]`);
    const restore = card?.contains(this.document.activeElement);
    this.entries.update((entries) => entries.filter((item) => item !== entry));
    if (restore && entry.origin?.isConnected) entry.origin.focus({ preventScroll: true });
    this.onClose.emit({ message: entry.message, reason });
  }
}
