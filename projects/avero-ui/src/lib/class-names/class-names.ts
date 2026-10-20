import { Directive, DoCheck, ElementRef, inject, input, OnDestroy, Renderer2 } from '@angular/core';

export type AvClassValue =
  string | null | undefined | boolean | Readonly<Record<string, unknown>> | readonly AvClassValue[];

/** Combines nested strings, arrays and conditional class maps. */
@Directive({ selector: '[avClass]', standalone: true })
export class AvClassNames implements DoCheck, OnDestroy {
  readonly avClass = input<AvClassValue>(null);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly renderer = inject(Renderer2);
  private readonly added = new Set<string>();

  ngDoCheck(): void {
    const classes = new Set<string>();
    this.collect(this.avClass(), classes, new Set());
    for (const name of this.added) {
      if (!classes.has(name)) {
        this.renderer.removeClass(this.element, name);
        this.added.delete(name);
      }
    }
    for (const name of classes) {
      if (!this.element.classList.contains(name)) {
        this.renderer.addClass(this.element, name);
        this.added.add(name);
      }
    }
  }

  ngOnDestroy(): void {
    for (const name of this.added) this.renderer.removeClass(this.element, name);
    this.added.clear();
  }

  private collect(value: AvClassValue, classes: Set<string>, visited: Set<object>): void {
    if (typeof value === 'string') {
      for (const token of value.split(/\s+/)) if (token) classes.add(token);
    } else if (value && typeof value === 'object' && !visited.has(value)) {
      visited.add(value);
      if (Array.isArray(value)) {
        for (const item of value) this.collect(item, classes, visited);
      } else {
        for (const [names, enabled] of Object.entries(value)) {
          if (enabled) this.collect(names, classes, visited);
        }
      }
    }
  }
}
