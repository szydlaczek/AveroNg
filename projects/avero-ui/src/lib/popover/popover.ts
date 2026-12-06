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
import { AvButton } from 'avero-ui/button';

/** A non-modal, anchored content panel. Uses the browser top layer when available. */
@Component({
  selector: 'av-popover',
  exportAs: 'avPopover',
  imports: [NgTemplateOutlet, AvButton],
  template: `
    <div
      #panel
      popover="manual"
      role="dialog"
      tabindex="-1"
      [id]="inputId()"
      [attr.aria-label]="ariaLabelledBy() ? null : ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledBy()"
      [style.width]="width()"
      [class.fallback-open]="visible() && fallback"
      (toggle)="nativeToggle($event)"
    >
      @if (showCloseIcon()) {
        <button
          avButton
          type="button"
          variant="ghost"
          class="close"
          [attr.aria-label]="closeAriaLabel()"
          (click)="hide()"
        >
          ×
        </button>
      }
      @if (content(); as template) {
        <ng-container
          [ngTemplateOutlet]="template"
          [ngTemplateOutletContext]="{ close: closeAction }"
        />
      } @else {
        <ng-content />
      }
    </div>
  `,
  styleUrl: './popover.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvPopover {
  readonly inputId = input(inject(AvIdGenerator).next('av-popover'));
  readonly ariaLabel = input('Popover');
  readonly ariaLabelledBy = input<string>();
  readonly width = input('320px');
  readonly dismissable = input(true);
  readonly closeOnEscape = input(true);
  readonly focusOnShow = input(true);
  readonly showCloseIcon = input(false);
  readonly closeAriaLabel = input('Close popover');
  readonly onShow = output<void>();
  readonly onHide = output<void>();
  private readonly shown = signal(false);
  readonly visible = this.shown.asReadonly();
  protected readonly content = contentChild<TemplateRef<unknown>>('content', {
    descendants: false,
  });
  protected readonly closeAction = () => this.hide();
  protected fallback = false;
  private readonly panel = viewChild<ElementRef<HTMLElement>>('panel');
  private readonly document = inject(DOCUMENT);
  private target?: HTMLElement;
  private originalAttributes?: (string | null)[];
  private stopTracking?: () => void;
  private opened = false;
  private static readonly stack = new Set<AvPopover>();

  constructor() {
    afterRenderEffect(() => {
      if (!this.visible()) return;
      this.width();
      const panel = this.panel()?.nativeElement;
      if (!panel || !this.target?.isConnected) {
        this.hide();
        return;
      }
      if (!this.opened) {
        this.fallback = typeof panel.showPopover !== 'function';
        if (!this.fallback) panel.showPopover();
        else panel.classList.add('fallback-open');
        this.opened = true;
        AvPopover.stack.add(this);
        this.track();
        this.align();
        if (this.focusOnShow()) {
          (
            panel.querySelector<HTMLElement>('[autofocus], [data-default-focus]') ??
            panel.querySelector<HTMLElement>(
              'button:not(:disabled), [href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]',
            ) ??
            panel
          ).focus({ preventScroll: true });
        }
        this.onShow.emit();
      } else this.align();
    });
    inject(DestroyRef).onDestroy(() => this.close(false, false));
  }

  /** The optional target overrides event.currentTarget (useful for delegated events). */
  show(event: Event, target?: HTMLElement): void {
    const anchor = target ?? event.currentTarget ?? event.target;
    if (
      !(anchor instanceof (this.document.defaultView?.HTMLElement ?? Object)) ||
      !(anchor as HTMLElement).isConnected
    )
      return;
    if (this.visible() && this.target === anchor) return;
    if (this.visible()) this.close(false, true);
    this.target = anchor as HTMLElement;
    this.originalAttributes = ['aria-expanded', 'aria-controls', 'aria-haspopup'].map((name) =>
      this.target!.getAttribute(name),
    );
    this.target.setAttribute('aria-expanded', 'true');
    this.target.setAttribute('aria-controls', this.inputId());
    this.target.setAttribute('aria-haspopup', 'dialog');
    this.shown.set(true);
  }

  toggle(event: Event, target?: HTMLElement): void {
    const anchor = target ?? event.currentTarget ?? event.target;
    if (this.visible() && this.target === anchor) this.hide();
    else this.show(event, target);
  }

  hide(): void {
    this.close(true, true);
  }

  protected nativeToggle(event: Event): void {
    if (
      (event as ToggleEvent).newState === 'closed' &&
      this.opened &&
      !this.panel()?.nativeElement.matches(':popover-open')
    )
      this.hide();
  }

  private readonly align = (): void => {
    const panel = this.panel()?.nativeElement;
    const window = this.document.defaultView;
    if (!panel || !window || !this.opened) return;
    if (!this.target?.isConnected) {
      this.close(false, true);
      return;
    }
    const anchor = this.target.getBoundingClientRect();
    const rect = panel.getBoundingClientRect();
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
    panel.style.left = `${left}px`;
    panel.style.top = `${top}px`;
    panel.dataset['placement'] = above ? 'above' : 'below';
  };

  private track(): void {
    const panel = this.panel()!.nativeElement;
    const window = this.document.defaultView;
    const outside = (event: PointerEvent) => {
      if (
        this.dismissable() &&
        !event.composedPath().includes(panel) &&
        !event.composedPath().includes(this.target!)
      )
        this.close(false, true);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && this.closeOnEscape() && [...AvPopover.stack].at(-1) === this) {
        event.preventDefault();
        event.stopPropagation();
        this.hide();
      }
    };
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(this.align) : undefined;
    observer?.observe(panel);
    observer?.observe(this.target!);
    const removal =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver(() => {
            if (!this.target?.isConnected) this.close(false, true);
          })
        : undefined;
    removal?.observe(this.document.body, { childList: true, subtree: true });
    window?.addEventListener('resize', this.align);
    this.document.addEventListener('scroll', this.align, true);
    this.document.addEventListener('pointerdown', outside, true);
    this.document.addEventListener('keydown', escape, true);
    this.stopTracking = () => {
      observer?.disconnect();
      removal?.disconnect();
      window?.removeEventListener('resize', this.align);
      this.document.removeEventListener('scroll', this.align, true);
      this.document.removeEventListener('pointerdown', outside, true);
      this.document.removeEventListener('keydown', escape, true);
    };
  }

  private close(restoreFocus: boolean, emit: boolean): void {
    if (!this.visible()) return;
    this.stopTracking?.();
    this.stopTracking = undefined;
    AvPopover.stack.delete(this);
    const panel = this.panel()?.nativeElement;
    const hadFocus = panel?.contains(this.document.activeElement);
    if (this.opened && !this.fallback) panel?.hidePopover();
    panel?.classList.remove('fallback-open');
    this.opened = false;
    this.shown.set(false);
    if (this.target) {
      ['aria-expanded', 'aria-controls', 'aria-haspopup'].forEach((name, index) => {
        const value = this.originalAttributes?.[index];
        if (value == null) this.target!.removeAttribute(name);
        else this.target!.setAttribute(name, value);
      });
      if (restoreFocus && hadFocus && this.target.isConnected)
        this.target.focus({ preventScroll: true });
    }
    this.target = undefined;
    this.originalAttributes = undefined;
    if (emit) this.onHide.emit();
  }
}
