import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type AvDividerLayout = 'horizontal' | 'vertical';
export type AvDividerType = 'solid' | 'dashed' | 'dotted';
export type AvDividerAlign = 'left' | 'center' | 'right' | 'top' | 'bottom';

@Component({
  selector: 'av-divider',
  standalone: true,
  template: '<span class="content"><ng-content /></span>',
  styleUrl: './divider.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    role: 'separator',
    '[attr.aria-orientation]': 'layout()',
    '[class.vertical]': 'layout() === "vertical"',
    '[class.start]': 'position() === "start"',
    '[class.end]': 'position() === "end"',
    '[style.--av-divider-style]': 'type()',
  },
})
export class AvDivider {
  readonly layout = input<AvDividerLayout>('horizontal');
  readonly type = input<AvDividerType>('solid');
  readonly align = input<AvDividerAlign>('center');
  protected readonly position = computed(() => {
    const vertical = this.layout() === 'vertical';
    if (this.align() === (vertical ? 'top' : 'left')) return 'start';
    if (this.align() === (vertical ? 'bottom' : 'right')) return 'end';
    return 'center';
  });
}
