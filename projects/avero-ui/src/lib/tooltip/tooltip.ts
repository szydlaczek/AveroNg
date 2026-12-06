import { DOCUMENT, isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import { AvIdGenerator } from 'avero-ui/core';
import {
  ApplicationRef,
  ChangeDetectionStrategy,
  Component,
  ComponentRef,
  computed,
  createComponent,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  EnvironmentInjector,
  inject,
  input,
  numberAttribute,
  PLATFORM_ID,
  TemplateRef,
} from '@angular/core';

export type AvTooltipPosition = 'top' | 'bottom' | 'left' | 'right';
export interface AvTooltipOptions {
  tooltipPosition?: AvTooltipPosition;
  tooltipEvent?: 'hover' | 'focus';
  showDelay?: number;
  hideDelay?: number;
  autoHide?: boolean;
  tooltipDisabled?: boolean;
}

@Component({
  selector: 'av-tooltip-panel',
  imports: [NgTemplateOutlet],
  template: `@if (template(); as value) {
      <ng-container [ngTemplateOutlet]="value" />
    } @else {
      {{ content() }}
    }`,
  styleUrl: './tooltip.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'tooltip', popover: 'manual' },
})
export class AvTooltipPanel {
  readonly content = input<string | TemplateRef<unknown>>('');
  protected readonly template = computed(() =>
    this.content() instanceof TemplateRef ? (this.content() as TemplateRef<unknown>) : null,
  );
}

/** Advisory text or non-interactive template content, shown without moving focus. */
@Directive({
  selector: '[avTooltip]',
  exportAs: 'avTooltip',
  host: {
    '(keydown.escape)': 'hide()',
    '(mouseenter)': 'enter()',
    '(mouseleave)': 'leave()',
    '(focusin)': 'focus()',
    '(focusout)': 'blur($event)',
  },
})
export class AvTooltip {
  readonly avTooltip = input<string | TemplateRef<unknown> | null>('');
  readonly tooltipPosition = input<AvTooltipPosition>('right');
  readonly tooltipEvent = input<'hover' | 'focus'>('hover');
  readonly showDelay = input(0, { transform: numberAttribute });
  readonly hideDelay = input(0, { transform: numberAttribute });
  readonly autoHide = input(true);
  readonly tooltipDisabled = input(false);
  readonly tooltipOptions = input<AvTooltipOptions>({});
  private readonly options = computed(() => ({
    tooltipPosition: this.tooltipPosition(),
    tooltipEvent: this.tooltipEvent(),
    showDelay: this.showDelay(),
    hideDelay: this.hideDelay(),
    autoHide: this.autoHide(),
    tooltipDisabled: this.tooltipDisabled(),
    ...this.tooltipOptions(),
  }));
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly app = inject(ApplicationRef);
  private readonly environment = inject(EnvironmentInjector);
  private readonly id = inject(AvIdGenerator).next('av-tooltip');
  private panel?: ComponentRef<AvTooltipPanel>;
  private showTimer?: ReturnType<typeof setTimeout>;
  private hideTimer?: ReturnType<typeof setTimeout>;
  private stopTracking?: () => void;
  private hovering = false;
  private focused = false;
  private overPanel = false;

  constructor() {
    effect(() => {
      const content = this.avTooltip();
      const options = this.options();
      if (options.tooltipDisabled || !content) this.hide();
      else if (this.panel) {
        this.panel.setInput('content', content);
        this.panel.changeDetectorRef.detectChanges();
        this.align();
      }
    });
    inject(DestroyRef).onDestroy(() => this.hide());
  }

  protected enter(): void {
    this.hovering = true;
    if (this.options().tooltipEvent === 'hover') this.scheduleShow();
  }
  protected leave(): void {
    this.hovering = false;
    this.scheduleHide();
  }
  protected focus(): void {
    this.focused = true;
    this.scheduleShow();
  }
  protected blur(event: FocusEvent): void {
    if (event.relatedTarget instanceof Node && this.element.contains(event.relatedTarget)) return;
    this.focused = false;
    this.scheduleHide();
  }

  private scheduleShow(): void {
    clearTimeout(this.hideTimer);
    clearTimeout(this.showTimer);
    if (this.panel || !this.browser || this.options().tooltipDisabled || !this.avTooltip()) return;
    const delay = Math.max(0, this.options().showDelay || 0);
    if (delay) this.showTimer = setTimeout(() => this.show(), delay);
    else this.show();
  }

  private scheduleHide(): void {
    if (
      this.focused ||
      (this.options().tooltipEvent === 'hover' && this.hovering) ||
      (!this.options().autoHide && this.overPanel)
    )
      return;
    clearTimeout(this.showTimer);
    clearTimeout(this.hideTimer);
    // A short bridge lets the pointer cross the gap to a hoverable tooltip.
    const delay = Math.max(this.options().autoHide ? 0 : 100, this.options().hideDelay || 0);
    if (delay) this.hideTimer = setTimeout(() => this.hide(), delay);
    else this.hide();
  }

  show(): void {
    clearTimeout(this.showTimer);
    clearTimeout(this.hideTimer);
    if (
      !this.browser ||
      !this.element.isConnected ||
      this.panel ||
      this.options().tooltipDisabled ||
      !this.avTooltip()
    )
      return;
    const host = this.document.createElement('av-tooltip-panel');
    host.id = this.id;
    this.document.body.appendChild(host);
    this.panel = createComponent(AvTooltipPanel, {
      hostElement: host,
      environmentInjector: this.environment,
    });
    this.panel.setInput('content', this.avTooltip());
    this.app.attachView(this.panel.hostView);
    this.panel.changeDetectorRef.detectChanges();
    host.showPopover?.();
    const describedBy =
      this.element.getAttribute('aria-describedby')?.split(/\s+/).filter(Boolean) ?? [];
    this.element.setAttribute(
      'aria-describedby',
      [...new Set([...describedBy, this.id])].join(' '),
    );
    host.addEventListener('mouseenter', () => {
      this.overPanel = true;
      if (!this.options().autoHide) clearTimeout(this.hideTimer);
    });
    host.addEventListener('mouseleave', () => {
      this.overPanel = false;
      this.scheduleHide();
    });
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') this.hide();
    };
    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(this.align) : undefined;
    observer?.observe(host);
    observer?.observe(this.element);
    const removal = new MutationObserver(() => {
      if (!this.element.isConnected) this.hide();
    });
    removal.observe(this.document.body, { childList: true, subtree: true });
    this.document.addEventListener('keydown', escape, true);
    this.document.addEventListener('scroll', this.align, true);
    this.document.defaultView?.addEventListener('resize', this.align);
    this.stopTracking = () => {
      observer?.disconnect();
      removal.disconnect();
      this.document.removeEventListener('keydown', escape, true);
      this.document.removeEventListener('scroll', this.align, true);
      this.document.defaultView?.removeEventListener('resize', this.align);
    };
    this.align();
  }

  hide(): void {
    clearTimeout(this.showTimer);
    clearTimeout(this.hideTimer);
    this.stopTracking?.();
    this.stopTracking = undefined;
    this.overPanel = false;
    if (!this.panel) return;
    const host = this.panel.location.nativeElement as HTMLElement;
    this.app.detachView(this.panel.hostView);
    this.panel.destroy();
    this.panel = undefined;
    host.remove();
    const remaining = this.element
      .getAttribute('aria-describedby')
      ?.split(/\s+/)
      .filter((value) => value && value !== this.id)
      .join(' ');
    if (remaining) this.element.setAttribute('aria-describedby', remaining);
    else this.element.removeAttribute('aria-describedby');
  }

  private readonly align = (): void => {
    if (!this.panel) return;
    if (!this.element.isConnected) {
      this.hide();
      return;
    }
    const host = this.panel.location.nativeElement as HTMLElement;
    const anchor = this.element.getBoundingClientRect();
    const rect = host.getBoundingClientRect();
    const width =
      this.document.documentElement.clientWidth || this.document.defaultView!.innerWidth;
    const height = this.document.defaultView!.innerHeight;
    const spaces = {
      top: anchor.top,
      bottom: height - anchor.bottom,
      left: anchor.left,
      right: width - anchor.right,
    };
    const opposite: Record<AvTooltipPosition, AvTooltipPosition> = {
      top: 'bottom',
      bottom: 'top',
      left: 'right',
      right: 'left',
    };
    let position = this.options().tooltipPosition;
    const size = position === 'top' || position === 'bottom' ? rect.height : rect.width;
    if (spaces[position] < size + 8 && spaces[opposite[position]] > spaces[position])
      position = opposite[position];
    let left = anchor.left + (anchor.width - rect.width) / 2;
    let top = anchor.top + (anchor.height - rect.height) / 2;
    if (position === 'top') top = anchor.top - rect.height - 8;
    if (position === 'bottom') top = anchor.bottom + 8;
    if (position === 'left') left = anchor.left - rect.width - 8;
    if (position === 'right') left = anchor.right + 8;
    host.style.left = `${Math.max(8, Math.min(left, width - rect.width - 8))}px`;
    host.style.top = `${Math.max(8, Math.min(top, height - rect.height - 8))}px`;
    host.dataset['position'] = position;
  };
}
