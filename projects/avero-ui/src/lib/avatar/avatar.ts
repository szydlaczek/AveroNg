import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  contentChild,
  inject,
  input,
  linkedSignal,
  output,
  TemplateRef,
} from '@angular/core';

export type AvAvatarSize = 'normal' | 'large' | 'xlarge';
export type AvAvatarShape = 'square' | 'circle';

@Component({
  selector: 'av-avatar-group',
  standalone: true,
  template: '<ng-content />',
  styles:
    ':host { display: inline-flex; align-items: center; padding-inline-start: 0; isolation: isolate; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { role: 'group', '[attr.aria-label]': 'ariaLabel()' },
})
export class AvAvatarGroup {
  readonly ariaLabel = input('People');
}

@Component({
  selector: 'av-avatar',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './avatar.html',
  styleUrl: './avatar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-size]': 'size()',
    '[attr.data-shape]': 'shape()',
    '[class.grouped]': 'grouped',
    '[attr.role]': 'ariaLabel() ? "img" : null',
    '[attr.aria-label]': 'ariaLabel() || null',
  },
})
export class AvAvatar {
  readonly label = input('');
  /** Application-provided icon CSS class. Alternatively supply an #icon template. */
  readonly icon = input('');
  readonly image = input('');
  readonly imageAlt = input('');
  readonly ariaLabel = input('');
  readonly size = input<AvAvatarSize>('normal');
  readonly shape = input<AvAvatarShape>('square');
  readonly onImageError = output<Event>();
  protected readonly iconTemplate = contentChild<TemplateRef<unknown>>('icon');
  protected readonly grouped = !!inject(AvAvatarGroup, { optional: true });
  protected readonly failed = linkedSignal(() => {
    this.image();
    return false;
  });
  protected imageError(event: Event): void {
    if ((event.target as HTMLImageElement).getAttribute('src') !== this.image()) return;
    this.failed.set(true);
    this.onImageError.emit(event);
  }
}
