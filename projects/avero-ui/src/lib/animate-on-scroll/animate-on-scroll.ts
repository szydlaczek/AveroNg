import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';

/** Applies application CSS classes when the host crosses a viewport threshold. */
@Directive({ selector: '[avAnimateOnScroll]', standalone: true, exportAs: 'avAnimateOnScroll' })
export class AvAnimateOnScroll {
  readonly enterClass = input('');
  readonly leaveClass = input('');
  readonly once = input(true, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly threshold = input(0);
  readonly rootMargin = input('0px');
  readonly onEnter = output<IntersectionObserverEntry>();
  readonly onLeave = output<IntersectionObserverEntry>();
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly reducedMotion = signal(false);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
      if (!media) return;
      const update = () => this.reducedMotion.set(media.matches);
      update();
      media.addEventListener('change', update);
      this.destroyRef.onDestroy(() => media.removeEventListener('change', update));
    });
    afterRenderEffect((cleanup) => {
      const enter = this.tokens(this.enterClass()),
        leave = this.tokens(this.leaveClass());
      const once = this.once(),
        disabled = this.disabled(),
        reduced = this.reducedMotion();
      const threshold = Number.isFinite(this.threshold())
        ? Math.max(0, Math.min(1, this.threshold()))
        : 0;
      const margin = this.rootMargin().trim();
      const rootMargin = /^-?\d*\.?\d+(px|%)(\s+-?\d*\.?\d+(px|%)){0,3}$/.test(margin)
        ? margin
        : '0px';
      if (disabled || reduced || typeof IntersectionObserver === 'undefined') return;
      const owned = new Set<string>();
      const clear = () => {
        owned.forEach((name) => this.host.classList.remove(name));
        owned.clear();
      };
      const apply = (names: string[]) => {
        clear();
        names.forEach((name) => {
          if (!this.host.classList.contains(name)) {
            this.host.classList.add(name);
            owned.add(name);
          }
        });
      };
      let inside = false,
        stopped = false;
      const observer = new IntersectionObserver(
        (entries) => {
          if (stopped) return;
          for (const entry of entries) {
            if (entry.target !== this.host) continue;
            const visible = entry.isIntersecting && entry.intersectionRatio >= threshold;
            if (visible === inside) continue;
            inside = visible;
            apply(visible ? enter : leave);
            (visible ? this.onEnter : this.onLeave).emit(entry);
            if (visible && once) {
              stopped = true;
              observer.disconnect();
              break;
            }
          }
        },
        { threshold, rootMargin },
      );
      observer.observe(this.host);
      cleanup(() => {
        stopped = true;
        observer.disconnect();
        clear();
      });
    });
  }
  private tokens(value: string): string[] {
    return [...new Set(value.trim().split(/\s+/).filter(Boolean))];
  }
}
