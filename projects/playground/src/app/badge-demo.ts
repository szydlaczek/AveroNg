import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvAvatar } from 'avero-ui/avatar';
import { AvBadge, AvBadgeSeverity, AvOverlayBadge } from 'avero-ui/badge';
import { AvButton } from 'avero-ui/button';

@Component({
  selector: 'app-badge-demo',
  imports: [AvAvatar, AvBadge, AvButton, AvOverlayBadge, RouterLink],
  templateUrl: './badge-demo.html',
  styleUrls: ['./component-demo.scss', './badge-demo.scss'],
})
export class BadgeDemo {
  protected readonly severities: AvBadgeSeverity[] = [
    'primary',
    'secondary',
    'success',
    'info',
    'warn',
    'danger',
    'contrast',
  ];
  protected readonly sizes = ['small', 'normal', 'large', 'xlarge'] as const;
  protected readonly count = signal(2);
  protected readonly hidden = signal(false);
  protected readonly example = `import { AvBadge, AvOverlayBadge } from 'avero-ui';

<av-badge [value]="2" severity="success" />
<av-badge value="99+" badgeSize="large" />
<av-badge severity="danger" role="img" aria-label="New activity" />

<av-overlay-badge [value]="count" severity="danger">
  <button type="button" [attr.aria-label]="'Inbox, ' + count + ' unread messages'">
    <span aria-hidden="true">✉</span>
  </button>
</av-overlay-badge>

<button type="button">Notifications <av-badge [value]="count" /></button>`;
}
