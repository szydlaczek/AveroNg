import {
  afterRenderEffect,
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  untracked,
} from '@angular/core';

/** Focuses a native focusable host after rendering, when enabled. */
@Directive({ selector: '[avAutoFocus]', standalone: true })
export class AvAutoFocus {
  readonly avAutoFocus = input(true, { transform: booleanAttribute });
  readonly preventScroll = input(true, { transform: booleanAttribute });
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    afterRenderEffect(() => {
      if (!this.avAutoFocus()) return;
      const host = this.host;
      if (
        !host.isConnected ||
        host.matches(':disabled') ||
        host.closest('[hidden], [inert], [aria-disabled="true"]')
      )
        return;
      host.focus({ preventScroll: untracked(this.preventScroll) });
    });
  }
}
