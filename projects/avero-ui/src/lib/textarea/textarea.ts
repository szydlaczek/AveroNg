import { AvFluidControl } from 'avero-ui/fluid';
import {
  afterEveryRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
} from '@angular/core';
import type { AvInputSize } from 'avero-ui/input';
import { NgControl } from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

/** Enhances a native textarea and preserves its native Angular forms accessor. */
@Component({
  hostDirectives: [{ directive: AvFluidControl, inputs: ['fluid'] }],
  selector: 'textarea[avTextarea]',
  standalone: true,
  template: '',
  styleUrl: './textarea.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'av-textarea',
    '[attr.data-av-size]': 'avSize()',
    '[attr.data-auto-resize]': 'autoResize()',
    '[attr.data-variant]': 'variant()',
    '(input)': 'resize()',
  },
})
export class AvTextarea {
  readonly avSize = input<AvInputSize>('md');
  readonly autoResize = input(false, { transform: booleanAttribute });
  readonly variant = input<'outlined' | 'filled'>('outlined');
  private readonly element = inject(ElementRef<HTMLTextAreaElement>).nativeElement;
  private readonly control = inject(NgControl, { optional: true, self: true });
  private observer?: ResizeObserver;
  private previous = '';
  private originalHeight: string | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    let subscribed = false;
    afterEveryRender(() => {
      if (!subscribed && this.control?.valueChanges) {
        subscribed = true;
        this.control.valueChanges
          .pipe(takeUntilDestroyed(destroyRef))
          .subscribe(() => this.resize());
      }
      if (!this.observer && typeof ResizeObserver !== 'undefined') {
        this.observer = new ResizeObserver(() => this.resize());
        this.observer.observe(this.element);
      }
      this.resize();
    });
    destroyRef.onDestroy(() => this.observer?.disconnect());
  }

  protected resize(): void {
    const element = this.element;
    if (!this.autoResize()) {
      if (this.originalHeight !== null) element.style.height = this.originalHeight;
      this.originalHeight = null;
      this.previous = '';
      return;
    }
    const view = element.ownerDocument.defaultView;
    if (!view || !element.clientWidth) return;
    const style = view.getComputedStyle(element);
    const signature = JSON.stringify([
      element.value,
      element.clientWidth,
      element.rows,
      style.font,
      style.padding,
      style.borderWidth,
      style.minHeight,
      style.maxHeight,
    ]);
    if (signature === this.previous) return;
    this.previous = signature;
    this.originalHeight ??= element.style.height;
    // Measure the native rows height first so clearing also shrinks the field.
    element.style.height = 'auto';
    const minimum = element.offsetHeight;
    element.style.height = '0px';
    const borders = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
    element.style.height = `${Math.max(minimum, element.scrollHeight + borders)}px`;
  }
}
