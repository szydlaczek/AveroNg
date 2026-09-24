import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  Directive,
  inject,
  input,
  model,
  output,
  TemplateRef,
} from '@angular/core';

export interface AvFieldsetToggleEvent {
  originalEvent: Event;
  collapsed: boolean;
}

@Directive({ selector: 'ng-template[avFieldsetHeader]', standalone: true })
export class AvFieldsetHeader {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Component({
  selector: 'av-fieldset',
  standalone: true,
  imports: [NgTemplateOutlet],
  template: `<fieldset>
      <legend [id]="inputId() + '-legend'">
        @if (toggleable()) {
          <button
            type="button"
            [id]="inputId() + '-toggle'"
            [disabled]="disabled()"
            [attr.aria-expanded]="!hidden()"
            [attr.aria-controls]="inputId() + '-content'"
            [attr.aria-label]="toggleAriaLabel()"
            [attr.aria-labelledby]="toggleAriaLabelledBy()"
            (click)="toggle($event)"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3 8h10" />
              @if (hidden()) {
                <path d="M8 3v10" />
              }
            </svg>
            <ng-container [ngTemplateOutlet]="label" />
          </button>
        } @else {
          <span class="label"><ng-container [ngTemplateOutlet]="label" /></span>
        }
      </legend>
      <div
        class="content"
        role="region"
        [id]="inputId() + '-content'"
        [attr.aria-labelledby]="inputId() + (toggleable() ? '-toggle' : '-legend')"
        [hidden]="hidden()"
      >
        <ng-content />
      </div>
    </fieldset>
    <ng-template #label>
      @if (header(); as template) {
        <ng-container [ngTemplateOutlet]="template" />
      } @else {
        {{ legend() }}
      }
    </ng-template>`,
  styleUrl: './fieldset.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvFieldset {
  readonly inputId = input.required<string>();
  readonly legend = input('');
  readonly toggleable = input(false, { transform: booleanAttribute });
  readonly collapsed = model(false);
  /** Locks the toggle only; projected form controls remain enabled. */
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly toggleAriaLabel = input<string | null>(null);
  readonly toggleAriaLabelledBy = input<string | null>(null);
  readonly onBeforeToggle = output<AvFieldsetToggleEvent>();
  readonly onAfterToggle = output<AvFieldsetToggleEvent>();
  private readonly headerDirective = contentChild(AvFieldsetHeader, { descendants: false });
  private readonly headerTemplate = contentChild<TemplateRef<unknown>>('header', {
    descendants: false,
  });
  protected readonly header = computed(
    () => this.headerDirective()?.template ?? this.headerTemplate(),
  );
  protected readonly hidden = computed(() => this.toggleable() && this.collapsed());
  toggle(originalEvent: Event): void {
    if (!this.toggleable() || this.disabled()) return;
    const event = { originalEvent, collapsed: !this.collapsed() };
    this.onBeforeToggle.emit(event);
    this.collapsed.set(event.collapsed);
    this.onAfterToggle.emit(event);
  }
}
