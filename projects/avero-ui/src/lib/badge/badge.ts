import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';

export type AvBadgeSeverity =
  'primary' | 'secondary' | 'success' | 'info' | 'warn' | 'danger' | 'contrast';
export type AvBadgeSize = 'small' | 'normal' | 'large' | 'xlarge';

@Component({
  selector: 'av-badge',
  standalone: true,
  template: '{{ value() }}',
  styleUrl: './badge.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-severity]': 'severity()',
    '[attr.data-size]': 'badgeSize()',
    '[class.dot]': 'dot()',
    '[class.badge-disabled]': 'badgeDisabled()',
  },
})
export class AvBadge {
  readonly value = input<string | number | null | undefined>(null);
  readonly severity = input<AvBadgeSeverity>('primary');
  readonly badgeSize = input<AvBadgeSize>('normal');
  readonly badgeDisabled = input(false, { transform: booleanAttribute });
  protected readonly dot = computed(() => this.value() == null || this.value() === '');
}

@Component({
  selector: 'av-overlay-badge',
  standalone: true,
  imports: [AvBadge],
  template: `<ng-content /><av-badge
      [value]="value()"
      [severity]="severity()"
      [badgeSize]="badgeSize()"
      [badgeDisabled]="badgeDisabled()"
      [attr.role]="badgeLabel() ? 'img' : null"
      [attr.aria-label]="badgeLabel() || null"
    />`,
  styles: `
    :host {
      position: relative;
      display: inline-flex;
      vertical-align: middle;
    }
    av-badge {
      position: absolute;
      top: 0;
      inset-inline-end: 0;
      transform: translate(50%, -50%);
      z-index: 1;
      box-shadow: 0 0 0 2px var(--av-overlay-badge-border, var(--av-surface, white));
      pointer-events: none;
    }
    :host-context([dir='rtl']) av-badge {
      transform: translate(-50%, -50%);
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvOverlayBadge {
  readonly value = input<string | number | null | undefined>(null);
  readonly severity = input<AvBadgeSeverity>('primary');
  readonly badgeSize = input<AvBadgeSize>('normal');
  readonly badgeDisabled = input(false, { transform: booleanAttribute });
  readonly badgeLabel = input('');
}
