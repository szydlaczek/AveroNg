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
  AvConfirmDialogPosition,
} from './confirmation-service';

@Component({
  selector: 'av-confirm-dialog',
  standalone: true,
  imports: [NgTemplateOutlet, AvButton],
  template: `
    <dialog
      #dialog
      [id]="inputId()"
      role="alertdialog"
      aria-modal="true"
      [attr.aria-label]="confirmation()?.header || header()"
      [attr.aria-describedby]="headlessTemplate() ? null : inputId() + '-message'"
      [attr.data-position]="confirmation()?.position || position()"
      (cancel)="cancel($event)"
      (click)="backdrop($event)"
    >
      @if (confirmation(); as item) {
        @if (headlessTemplate(); as template) {
          <ng-container
            [ngTemplateOutlet]="template"
            [ngTemplateOutletContext]="{
              $implicit: item,
              onAccept: acceptAction,
              onReject: rejectAction,
            }"
          />
        } @else {
          <header>
            <div class="heading">
              @if (headerTemplate(); as template) {
                <ng-container
                  [ngTemplateOutlet]="template"
                  [ngTemplateOutletContext]="{ $implicit: item }"
                />
              } @else {
                <h2>{{ item.header || header() }}</h2>
              }
            </div>
            @if (closable()) {
              <button
                avButton
                variant="ghost"
                class="close"
                aria-label="Close confirmation"
                (click)="dismiss()"
              >
                ×
              </button>
            }
          </header>
          <div class="message" [id]="inputId() + '-message'">
            @if (messageTemplate(); as template) {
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
            @if (footerTemplate(); as template) {
              <ng-container
                [ngTemplateOutlet]="template"
                [ngTemplateOutletContext]="{
                  $implicit: item,
                  onAccept: acceptAction,
                  onReject: rejectAction,
                }"
              />
            } @else {
              <button avButton variant="secondary" data-default-focus (click)="reject()">
                {{ item.rejectLabel || rejectLabel() }}
              </button>
              <button avButton [variant]="item.severity || 'primary'" (click)="accept()">
                {{ item.acceptLabel || acceptLabel() }}
              </button>
            }
          </footer>
        }
      }
    </dialog>
  `,
  styleUrl: './confirm-dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvConfirmDialog {
  readonly key = input<string>();
  readonly inputId = input(inject(AvIdGenerator).next('av-confirm-dialog'));
  readonly header = input('Confirmation');
  readonly acceptLabel = input('Confirm');
  readonly rejectLabel = input('Cancel');
  readonly position = input<AvConfirmDialogPosition>('center');
  readonly closable = input(true);
  readonly closeOnEscape = input(true);
  readonly dismissableMask = input(false);
  readonly onHide = output<'accept' | AvConfirmationRejectReason | 'close'>();
  protected readonly confirmation = signal<AvConfirmation | null>(null);
  protected readonly headerTemplate = contentChild<TemplateRef<unknown>>('header');
  protected readonly messageTemplate = contentChild<TemplateRef<unknown>>('message');
  protected readonly footerTemplate = contentChild<TemplateRef<unknown>>('footer');
  protected readonly headlessTemplate = contentChild<TemplateRef<unknown>>('headless');
  protected readonly acceptAction = () => this.accept();
  protected readonly rejectAction = () => this.reject();
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly document = inject(DOCUMENT);
  private trigger?: HTMLElement;
  private triggerAttributes?: [string | null, string | null];

  constructor() {
    const service = inject(AvConfirmationService);
    service.confirmations.pipe(takeUntilDestroyed()).subscribe((item) => {
      if (item.key !== this.key()) return;
      this.closeDialog();
      this.trigger = item.target ?? (this.document.activeElement as HTMLElement | undefined);
      if (this.trigger) {
        this.triggerAttributes = [
          this.trigger.getAttribute('aria-expanded'),
          this.trigger.getAttribute('aria-controls'),
        ];
        this.trigger.setAttribute('aria-expanded', 'true');
        this.trigger.setAttribute('aria-controls', this.inputId());
      }
      this.confirmation.set({ ...item });
    });
    service.closeRequests.pipe(takeUntilDestroyed()).subscribe((key) => {
      if (key === this.key() && this.confirmation()) {
        this.closeDialog();
        this.onHide.emit('close');
      }
    });
    afterRenderEffect(() => {
      if (!this.confirmation()) return;
      const dialog = this.dialog()?.nativeElement;
      if (!dialog) return;
      if (!dialog.open) {
        dialog.showModal();
        dialog.querySelector<HTMLElement>('[data-default-focus]')?.focus();
      }
    });
    inject(DestroyRef).onDestroy(() => this.closeDialog());
  }

  accept(): void {
    this.finish('accept');
  }
  reject(): void {
    this.finish('reject');
  }
  dismiss(): void {
    this.finish('dismiss');
  }

  protected cancel(event: Event): void {
    event.preventDefault();
    if (this.closeOnEscape()) this.dismiss();
  }

  protected backdrop(event: MouseEvent): void {
    const dialog = this.dialog()!.nativeElement;
    const rect = dialog.getBoundingClientRect();
    if (
      this.dismissableMask() &&
      event.target === dialog &&
      (event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom)
    ) {
      this.dismiss();
    }
  }

  private finish(reason: 'accept' | AvConfirmationRejectReason): void {
    const item = this.confirmation();
    if (!item) return;
    this.closeDialog();
    this.onHide.emit(reason);
    if (reason === 'accept') item.accept?.();
    else item.reject?.(reason);
  }

  private closeDialog(): void {
    const dialog = this.dialog()?.nativeElement;
    if (dialog?.open) dialog.close();
    this.confirmation.set(null);
    if (this.trigger) {
      ['aria-expanded', 'aria-controls'].forEach((name, index) => {
        const value = this.triggerAttributes?.[index];
        if (value == null) this.trigger!.removeAttribute(name);
        else this.trigger!.setAttribute(name, value);
      });
      if (this.trigger.isConnected) this.trigger.focus();
    }
    this.trigger = undefined;
    this.triggerAttributes = undefined;
  }
}
