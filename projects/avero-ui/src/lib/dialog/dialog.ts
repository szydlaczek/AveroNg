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
  model,
  output,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { AvButton } from 'avero-ui/button';

export type AvDialogPosition =
  | 'center'
  | 'left'
  | 'right'
  | 'top'
  | 'bottom'
  | 'topleft'
  | 'topright'
  | 'bottomleft'
  | 'bottomright';

/** A controlled overlay with native modal focus management and projected content. */
@Component({
  selector: 'av-dialog',
  standalone: true,
  imports: [NgTemplateOutlet, AvButton],
  template: `
    <dialog
      #dialog
      [id]="inputId()"
      [attr.aria-modal]="modal() ? 'true' : null"
      [attr.aria-label]="
        ariaLabel() || (headlessTemplate() || headerTemplate() ? header() || 'Dialog' : null)
      "
      [attr.aria-labelledby]="
        !ariaLabel() && !headlessTemplate() && !headerTemplate() ? inputId() + '-title' : null
      "
      [attr.data-position]="position()"
      [class.maximized]="maximized()"
      (cancel)="cancel($event)"
      (close)="nativeClose()"
      (click)="backdrop($event)"
      (keydown.escape)="escape($event)"
    >
      @if (headlessTemplate(); as template) {
        <div class="headless">
          <ng-container
            [ngTemplateOutlet]="template"
            [ngTemplateOutletContext]="{ close: closeAction }"
          />
        </div>
      } @else {
        <header>
          <div class="heading">
            @if (headerTemplate(); as template) {
              <ng-container [ngTemplateOutlet]="template" />
            } @else {
              <h2 [id]="inputId() + '-title'">{{ header() || 'Dialog' }}</h2>
            }
          </div>
          @if (maximizable()) {
            <button
              avButton
              variant="ghost"
              class="icon-button"
              [attr.aria-label]="maximized() ? 'Restore dialog' : 'Maximize dialog'"
              [attr.aria-pressed]="maximized()"
              (click)="toggleMaximize()"
            >
              <span aria-hidden="true">{{ maximized() ? '❐' : '□' }}</span>
            </button>
          }
          @if (closable()) {
            <button
              avButton
              variant="ghost"
              class="icon-button"
              aria-label="Close dialog"
              (click)="close()"
            >
              <span aria-hidden="true">×</span>
            </button>
          }
        </header>
        <div class="content"><ng-content /></div>
        @if (footerTemplate(); as template) {
          <footer>
            <ng-container
              [ngTemplateOutlet]="template"
              [ngTemplateOutletContext]="{ close: closeAction }"
            />
          </footer>
        }
      }
    </dialog>
  `,
  styleUrl: './dialog.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvDialog {
  readonly visible = model(false);
  readonly maximized = model(false);
  readonly inputId = input(inject(AvIdGenerator).next('av-dialog'));
  readonly header = input('');
  readonly ariaLabel = input<string>();
  readonly modal = input(false);
  readonly closable = input(true);
  readonly closeOnEscape = input(true);
  readonly dismissableMask = input(false);
  readonly maximizable = input(false);
  readonly position = input<AvDialogPosition>('center');
  readonly width = input('480px');
  /** Maximum viewport widths in px mapped to dialog widths, e.g. { '640px': '90vw' }. */
  readonly breakpoints = input<Record<string, string>>({});
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  readonly onMaximize = output<boolean>();
  protected readonly headerTemplate = contentChild<TemplateRef<unknown>>('header', {
    descendants: false,
  });
  protected readonly footerTemplate = contentChild<TemplateRef<unknown>>('footer', {
    descendants: false,
  });
  protected readonly headlessTemplate = contentChild<TemplateRef<unknown>>('headless', {
    descendants: false,
  });
  protected readonly closeAction = () => this.close();
  private readonly dialog = viewChild<ElementRef<HTMLDialogElement>>('dialog');
  private readonly document = inject(DOCUMENT);
  private trigger?: HTMLElement;
  private opened = false;
  private openedModal = false;
  private stopSizing?: () => void;

  constructor() {
    afterRenderEffect(() => {
      const dialog = this.dialog()?.nativeElement;
      if (!dialog) return;
      const visible = this.visible();
      const modal = this.modal();
      if (visible) {
        if (this.opened && this.openedModal !== modal) dialog.close();
        if (!dialog.open) {
          const firstOpen = !this.opened;
          if (firstOpen) this.trigger = this.document.activeElement as HTMLElement;
          this.openedModal = modal;
          if (modal) dialog.showModal();
          else dialog.show();
          this.opened = true;
          dialog
            .querySelector<HTMLElement>('[autofocus], [data-default-focus]')
            ?.focus({ preventScroll: true });
          if (firstOpen) this.onShow.emit();
        }
      } else if (this.opened) this.hide();
    });
    afterRenderEffect(() => {
      const dialog = this.dialog()?.nativeElement;
      const window = this.document.defaultView;
      if (!dialog || !window) return;
      const width = this.width();
      const breakpoints = this.breakpoints();
      this.stopSizing?.();
      const queries = Object.entries(breakpoints)
        .filter(([limit]) => /^\d+(\.\d+)?px$/.test(limit))
        .sort(([a], [b]) => parseFloat(a) - parseFloat(b))
        .map(([limit, size]) => ({ query: window.matchMedia(`(max-width: ${limit})`), size }));
      const update = () => {
        dialog.style.width = queries.find((entry) => entry.query.matches)?.size ?? width;
      };
      queries.forEach(({ query }) => query.addEventListener('change', update));
      update();
      this.stopSizing = () =>
        queries.forEach(({ query }) => query.removeEventListener('change', update));
    });
    inject(DestroyRef).onDestroy(() => {
      this.stopSizing?.();
      this.hide(false);
    });
  }

  close(): void {
    this.visible.set(false);
    this.hide();
  }

  toggleMaximize(): void {
    this.maximized.update((value) => !value);
    this.onMaximize.emit(this.maximized());
  }

  protected cancel(event: Event): void {
    event.preventDefault();
    if (this.closeOnEscape()) this.close();
  }

  protected escape(event: Event): void {
    // Non-modal native dialogs do not dispatch cancel on Escape.
    if (!this.modal() && this.closeOnEscape()) {
      event.preventDefault();
      this.close();
    }
  }

  protected nativeClose(): void {
    // Ignore queued native close events if the dialog has already reopened.
    if (!this.dialog()?.nativeElement.open && this.opened) this.close();
  }

  protected backdrop(event: MouseEvent): void {
    const dialog = this.dialog()!.nativeElement;
    const rect = dialog.getBoundingClientRect();
    if (
      this.modal() &&
      this.dismissableMask() &&
      event.target === dialog &&
      (event.clientX < rect.left ||
        event.clientX > rect.right ||
        event.clientY < rect.top ||
        event.clientY > rect.bottom)
    )
      this.close();
  }

  private hide(emit = true): void {
    if (!this.opened) return;
    this.opened = false;
    const dialog = this.dialog()?.nativeElement;
    if (dialog?.open) dialog.close();
    this.maximized.set(false);
    if (this.trigger?.isConnected) this.trigger.focus({ preventScroll: true });
    this.trigger = undefined;
    if (emit) this.onHide.emit();
  }
}
