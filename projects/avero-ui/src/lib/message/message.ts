import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  input,
  TemplateRef,
} from '@angular/core';

export type AvMessageSeverity = 'success' | 'info' | 'warn' | 'error' | 'secondary' | 'contrast';
export type AvMessageVariant = 'filled' | 'outlined' | 'simple';
export type AvMessageSize = 'sm' | 'md' | 'lg';

/** Inline feedback. Put the severity in the text as well as the visual styling. */
@Component({
  selector: 'av-message',
  standalone: true,
  imports: [NgTemplateOutlet],
  template: `
    <span class="icon" aria-hidden="true">
      @if (iconTemplate(); as template) {
        <ng-container [ngTemplateOutlet]="template" />
      } @else if (icon()) {
        <span [class]="icon()"></span>
      } @else {
        {{ symbol() }}
      }
    </span>
    <div class="content">
      @if (text()) {
        {{ text() }}
      }
      <ng-content />
    </div>
  `,
  styleUrl: './message.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-severity]': 'severity()',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'avSize()',
    '[attr.role]':
      "messageRole() === 'none' ? null : messageRole() ?? (severity() === 'error' ? 'alert' : 'status')",
    '[attr.aria-atomic]': "messageRole() === 'none' ? null : 'true'",
  },
})
export class AvMessage {
  readonly severity = input<AvMessageSeverity>('info');
  readonly variant = input<AvMessageVariant>('filled');
  readonly avSize = input<AvMessageSize>('md');
  readonly text = input('');
  /** Optional application-provided icon CSS class. */
  readonly icon = input('');
  /** Defaults to alert for errors and status otherwise. Use none for static examples. */
  readonly messageRole = input<'alert' | 'status' | 'none' | null>(null);
  protected readonly iconTemplate = contentChild<TemplateRef<unknown>>('icon');
  protected readonly symbol = computed(
    () =>
      ({ success: '✓', info: 'ⓘ', warn: '⚠', error: '⊗', secondary: 'ⓘ', contrast: 'ⓘ' })[
        this.severity()
      ],
  );
}
