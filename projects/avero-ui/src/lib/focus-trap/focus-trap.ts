import {
  booleanAttribute,
  Directive,
  effect,
  ElementRef,
  inject,
  input,
  OnDestroy,
  Renderer2,
} from '@angular/core';

const traps = new WeakMap<HTMLElement, AvFocusTrap>();
const selector =
  'a[href],area[href],input,select,textarea,button,iframe,object,embed,audio[controls],video[controls],summary,[contenteditable],[tabindex]';

/** Keeps Tab navigation inside the host; does not move focus on activation. */
@Directive({
  selector: '[avFocusTrap]',
  standalone: true,
  host: { '(keydown)': 'keydown($event)' },
})
export class AvFocusTrap implements OnDestroy {
  readonly avFocusTrap = input(true, { transform: booleanAttribute });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private addedTabindex = false;

  constructor() {
    traps.set(this.host, this);
    effect(() => {
      if (!this.avFocusTrap()) this.restoreTabindex();
    });
  }

  protected keydown(event: KeyboardEvent): void {
    if (
      !this.avFocusTrap() ||
      event.key !== 'Tab' ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    // The innermost enabled trap owns keyboard navigation.
    for (const target of event.composedPath()) {
      if (target === this.host) break;
      if (traps.get(target as HTMLElement)?.avFocusTrap()) return;
    }
    const elements = this.tabbable();
    event.preventDefault();
    if (!elements.length) {
      if (!this.host.hasAttribute('tabindex')) {
        this.renderer.setAttribute(this.host, 'tabindex', '-1');
        this.addedTabindex = true;
      }
      this.host.focus();
      return;
    }
    this.restoreTabindex();
    const index = elements.indexOf(this.host.ownerDocument.activeElement as HTMLElement);
    const next =
      index < 0
        ? event.shiftKey
          ? elements.length - 1
          : 0
        : (index + (event.shiftKey ? -1 : 1) + elements.length) % elements.length;
    elements[next].focus();
  }

  private tabbable(): HTMLElement[] {
    const elements = Array.from(this.host.querySelectorAll<HTMLElement>(selector)).filter(
      (element) => {
        if (
          element.tabIndex < 0 ||
          element.matches(':disabled') ||
          element.closest('[hidden],[inert]') ||
          element.matches('input[type="hidden"]')
        )
          return false;
        const view = element.ownerDocument.defaultView;
        for (
          let ancestor: HTMLElement | null = element;
          ancestor;
          ancestor = ancestor.parentElement
        ) {
          const style = view?.getComputedStyle(ancestor);
          if (
            style?.display === 'none' ||
            style?.visibility === 'hidden' ||
            style?.visibility === 'collapse'
          )
            return false;
          if (ancestor.tagName === 'DETAILS' && !ancestor.hasAttribute('open')) {
            const summary = ancestor.querySelector('summary');
            if (!summary?.contains(element)) return false;
          }
        }
        return true;
      },
    );
    const filtered = elements.filter((element) => {
      if (!element.matches('input[type="radio"]')) return true;
      const radio = element as HTMLInputElement;
      if (!radio.name) return true;
      const group = elements.filter(
        (candidate) =>
          candidate.matches('input[type="radio"]') &&
          (candidate as HTMLInputElement).name === radio.name &&
          (candidate as HTMLInputElement).form === radio.form,
      ) as HTMLInputElement[];
      return element === (group.find((candidate) => candidate.checked) ?? group[0]);
    });
    return filtered.sort(
      (a, b) => (a.tabIndex > 0 ? a.tabIndex : Infinity) - (b.tabIndex > 0 ? b.tabIndex : Infinity),
    );
  }

  private restoreTabindex(): void {
    if (this.addedTabindex) {
      if (this.host.getAttribute('tabindex') === '-1')
        this.renderer.removeAttribute(this.host, 'tabindex');
      this.addedTabindex = false;
    }
  }
  ngOnDestroy(): void {
    traps.delete(this.host);
    this.restoreTabindex();
  }
}
