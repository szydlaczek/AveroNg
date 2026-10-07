import { DOCUMENT } from '@angular/common';
import { afterRenderEffect, booleanAttribute, ChangeDetectionStrategy, Component, ElementRef, inject, input, viewChild } from '@angular/core';

const locks = new WeakMap<HTMLElement, { count: number; busy: string | null; inert: boolean }>();

@Component({
  selector: 'av-block-ui',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<dialog #mask [class.local]="!!target()" [attr.aria-label]="ariaLabel()" [attr.aria-modal]="target() ? null : 'true'" tabindex="-1" (cancel)="$event.preventDefault()">
    <div class="content"><ng-content /></div>
  </dialog>`,
  styleUrl: './block-ui.scss',
})
export class AvBlockUI {
  readonly blocked = input(false, { transform: booleanAttribute });
  readonly target = input<HTMLElement | ElementRef<HTMLElement> | null>(null);
  readonly ariaLabel = input('Content is busy');
  private readonly document = inject(DOCUMENT);
  private readonly mask = viewChild.required<ElementRef<HTMLDialogElement>>('mask');

  constructor() {
    afterRenderEffect((onCleanup) => {
      const value = this.target();
      if (!this.blocked()) return;
      const target = value instanceof ElementRef ? value.nativeElement : value;
      const area = target ?? this.document.body;
      const mask = this.mask().nativeElement;
      const previousFocus = this.document.activeElement as HTMLElement | null;
      const lock = locks.get(area) ?? { count: 0, busy: area.getAttribute('aria-busy'), inert: area.inert };
      locks.set(area, lock);
      lock.count++;
      area.setAttribute('aria-busy', 'true');
      const position = () => {
        if (!target) return;
        const rect = target.getBoundingClientRect();
        Object.assign(mask.style, { left: `${rect.left}px`, top: `${rect.top}px`, width: `${rect.width}px`, height: `${rect.height}px` });
      };
      const window = this.document.defaultView!;
      let observer: ResizeObserver | undefined;
      if (target) {
        if (target.contains(previousFocus)) previousFocus?.blur();
        target.inert = true;
        position();
        mask.show();
        // A local blocker must not steal focus from controls outside its target.
        if (previousFocus?.isConnected && !target.contains(previousFocus)) previousFocus.focus({ preventScroll: true });
        window.addEventListener('scroll', position, true);
        window.addEventListener('resize', position);
        if (typeof ResizeObserver !== 'undefined') {
          observer = new ResizeObserver(position);
          observer.observe(target);
        }
      } else {
        mask.showModal();
      }
      onCleanup(() => {
        observer?.disconnect();
        window.removeEventListener('scroll', position, true);
        window.removeEventListener('resize', position);
        mask.close();
        mask.removeAttribute('style');
        if (--lock.count === 0) {
          if (lock.busy === null) area.removeAttribute('aria-busy');
          else area.setAttribute('aria-busy', lock.busy);
          if (target) target.inert = lock.inert;
          locks.delete(area);
        }
        if (previousFocus?.isConnected && !previousFocus.closest('[inert]') &&
            (!target || this.document.activeElement === this.document.body || mask.contains(this.document.activeElement))) {
          previousFocus.focus({ preventScroll: true });
        }
      });
    });
  }
}
