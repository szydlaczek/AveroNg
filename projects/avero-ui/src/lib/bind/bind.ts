import {
  Directive,
  DoCheck,
  ElementRef,
  inject,
  input,
  OnDestroy,
  Renderer2,
  SecurityContext,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

export type AvBindAttributes = Readonly<
  Record<string, string | number | boolean | null | undefined>
>;

const booleanAttributes = new Set(
  'allowfullscreen async autofocus autoplay checked controls default defer disabled formnovalidate hidden inert ismap itemscope loop multiple muted nomodule novalidate open playsinline readonly required reversed selected'.split(
    ' ',
  ),
);
const urlAttributes = new Set([
  'href',
  'src',
  'action',
  'formaction',
  'poster',
  'cite',
  'background',
  'xlink:href',
]);

/** Applies DOM attributes, not component inputs or event handlers. */
@Directive({ selector: '[avBind]', standalone: true })
export class AvBind implements DoCheck, OnDestroy {
  readonly avBind = input<AvBindAttributes | null | undefined>(null);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly originals = new Map<string, string | null>();
  private readonly applied = new Map<string, string | null>();

  ngDoCheck(): void {
    const next = new Map<string, string | null>();
    for (const [key, value] of Object.entries(this.avBind() ?? {})) {
      const name = key.toLowerCase();
      if (!/^[a-z_][a-z0-9_.:-]*$/.test(name) || name.startsWith('on') || name === 'srcdoc')
        continue;
      // Executable resource URLs require explicit Angular bindings.
      if (
        (name === 'src' && ['SCRIPT', 'IFRAME', 'EMBED'].includes(this.element.tagName)) ||
        (name === 'data' && this.element.tagName === 'OBJECT') ||
        (name === 'href' && ['LINK', 'BASE'].includes(this.element.tagName))
      )
        continue;
      let text =
        value == null
          ? null
          : booleanAttributes.has(name) && typeof value === 'boolean'
            ? value
              ? ''
              : null
            : String(value);
      if (text !== null && urlAttributes.has(name))
        text = this.sanitizer.sanitize(SecurityContext.URL, text);
      next.set(name, text);
    }
    for (const name of this.applied.keys()) {
      if (!next.has(name)) {
        this.write(name, this.originals.get(name) ?? null);
        this.originals.delete(name);
        this.applied.delete(name);
      }
    }
    for (const [name, value] of next) {
      if (!this.applied.has(name)) this.originals.set(name, this.element.getAttribute(name));
      if (!this.applied.has(name) || this.applied.get(name) !== value) this.write(name, value);
      this.applied.set(name, value);
    }
  }

  ngOnDestroy(): void {
    for (const [name, value] of this.originals) this.write(name, value);
    this.originals.clear();
    this.applied.clear();
  }

  private write(name: string, value: string | null): void {
    if (value === null) this.renderer.removeAttribute(this.element, name);
    else this.renderer.setAttribute(this.element, name, value);
  }
}
