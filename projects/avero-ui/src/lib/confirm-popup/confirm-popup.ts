import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import { AvIdGenerator } from 'avero-ui/core';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  contentChild,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AvButton } from 'avero-ui/button';
import {
  AvConfirmation,
  AvConfirmationRejectReason,
  AvConfirmationService,
} from 'avero-ui/confirm-dialog';

@Component({
  selector: 'av-confirm-popup',
  standalone: true,
  imports: [NgTemplateOutlet, AvButton],
  template: `
    <dialog
      #popup
      [id]="inputId()"
      role="alertdialog"
      aria-modal="true"
      [attr.aria-label]="confirmation()?.header || 'Confirmation'"
      [attr.aria-describedby]="headless() ? null : inputId() + '-content'"
      (cancel)="cancel($event)"
      (click)="backdrop($event)"
    >
      @if (confirmation(); as item) {
        @if (headless(); as template) {
          <ng-container
            [ngTemplateOutlet]="template"
            [ngTemplateOutletContext]="{
              $implicit: item,
              onAccept: acceptAction,
              onReject: rejectAction,
            }"
          />
        } @else {
          <div class="content" [id]="inputId() + '-content'">
            @if (content(); as template) {
              <ng-container
                [ngTemplateOutlet]="template"
                [ngTemplateOutletContext]="{ $implicit: item }"
              />
            } @else {
              @if (item.icon) {
                <span class="icon" aria-hidden="true">{{ item.icon }}</span>
              }
              <p>{{ item.message }}</p>
            }
          </div>
          <footer>
            <button avButton avSize="sm" variant="secondary" data-default-focus (click)="reject()">
              {{ item.rejectLabel || rejectLabel() }}
            </button>
            <button avButton avSize="sm" [variant]="item.severity || 'primary'" (click)="accept()">
              {{ item.acceptLabel || acceptLabel() }}
            </button>
          </footer>
        }
      }
    </dialog>
  `,
  styleUrl: './confirm-popup.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvConfirmPopup {
  readonly key = input<string>();
  readonly inputId = input(inject(AvIdGenerator).next('av-confirm-popup'));
  readonly acceptLabel = input('Confirm');
  readonly rejectLabel = input('Cancel');
  readonly closeOnEscape = input(true);
  readonly dismissable = input(true);
  readonly onHide = output<'accept' | AvConfirmationRejectReason | 'close'>();
  protected readonly confirmation = signal<AvConfirmation | null>(null);
  protected readonly content = contentChild<TemplateRef<unknown>>('content');
  protected readonly headless = contentChild<TemplateRef<unknown>>('headless');
  protected readonly acceptAction = () => this.accept();
  protected readonly rejectAction = () => this.reject();
  private readonly popup = viewChild<ElementRef<HTMLDialogElement>>('popup');
  private readonly document = inject(DOCUMENT);
  private target?: HTMLElement;
  private originalAttributes?: (string | null)[];
  private stopTracking?: () => void;

  constructor() {
    const service = inject(AvConfirmationService);
    service.confirmations.pipe(takeUntilDestroyed()).subscribe((item) => {
      if (item.key !== this.key() || !item.target?.isConnected) return;
      this.close();
      this.target = item.target;
      this.originalAttributes = ['aria-expanded', 'aria-controls'].map((name) =>
        this.target!.getAttribute(name),
      );
      this.target.setAttribute('aria-expanded', 'true');
      this.target.setAttribute('aria-controls', this.inputId());
      this.confirmation.set({ ...item });
    });
    service.closeRequests.pipe(takeUntilDestroyed()).subscribe((key) => {
      if (key === this.key() && this.confirmation()) {
        this.close();
        this.onHide.emit('close');
      }
    });
    afterRenderEffect(() => {
      if (!this.confirmation()) return;
      const popup = this.popup()?.nativeElement;
      if (!popup || popup.open) return;
      popup.showModal();
      this.align();
      (
        popup.querySelector<HTMLElement>('[autofocus], [data-default-focus]') ??
        popup.querySelector<HTMLElement>('button, [href], input, select, textarea, [tabindex="0"]')
      )?.focus({ preventScroll: true });
      const window = this.document.defaultView;
      window?.addEventListener('resize', this.align);
      this.document.addEventListener('scroll', this.align, true);
      const observer =
        typeof ResizeObserver !== 'undefined' ? new ResizeObserver(this.align) : undefined;
      observer?.observe(popup);
      if (this.target) observer?.observe(this.target);
      this.stopTracking = () => {
        window?.removeEventListener('resize', this.align);
        this.document.removeEventListener('scroll', this.align, true);
        observer?.disconnect();
      };
    });
    inject(DestroyRef).onDestroy(() => this.close());
  }

  accept(): void {
    this.finish('accept');
  }
  reject(): void {
    this.finish('reject');
  }

  protected cancel(event: Event): void {
    event.preventDefault();
    if (this.closeOnEscape()) this.finish('dismiss');
  }

  protected backdrop(event: MouseEvent): void {
    const popup = this.popup()!.nativeElement;
    const rect = popup.getBoundingClientRect();
    if (
      this.dismissable() &&
      event.target === popup &&
      (event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom)
    )
      this.finish('dismiss');
  }

  private readonly align = (): void => {
    const popup = this.popup()?.nativeElement;
    const window = this.document.defaultView;
    if (!popup?.open || !window) return;
    if (!this.target?.isConnected) {
      this.finish('dismiss');
      return;
    }
    const anchor = this.target.getBoundingClientRect();
    const rect = popup.getBoundingClientRect();
    const width = this.document.documentElement.clientWidth || window.innerWidth;
    const height = window.innerHeight;
    const above = height - anchor.bottom - 10 < rect.height && anchor.top > height - anchor.bottom;
    const left = Math.max(12, Math.min(anchor.left, width - rect.width - 12));
    const top = Math.max(
      12,
      Math.min(
        above ? anchor.top - rect.height - 10 : anchor.bottom + 10,
        height - rect.height - 12,
      ),
    );
    popup.style.left = `${left}px`;
    popup.style.top = `${top}px`;
    popup.dataset['placement'] = above ? 'above' : 'below';
  };

  private finish(reason: 'accept' | AvConfirmationRejectReason): void {
    const item = this.confirmation();
    if (!item) return;
    this.close();
    this.onHide.emit(reason);
    if (reason === 'accept') item.accept?.();
    else item.reject?.(reason);
  }

  private close(): void {
    this.stopTracking?.();
    this.stopTracking = undefined;
    const popup = this.popup()?.nativeElement;
    if (popup?.open) popup.close();
    this.confirmation.set(null);
    if (this.target) {
      ['aria-expanded', 'aria-controls'].forEach((name, index) => {
        const value = this.originalAttributes?.[index];
        if (value == null) this.target!.removeAttribute(name);
        else this.target!.setAttribute(name, value);
      });
      if (this.target.isConnected) this.target.focus({ preventScroll: true });
    }
    this.target = undefined;
    this.originalAttributes = undefined;
  }
}
