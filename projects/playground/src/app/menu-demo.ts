import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvMenu, AvMenuItem } from 'avero-ui/menu';
@Component({
  selector: 'app-menu-demo',
  imports: [AvMenu, AvButton, RouterLink],
  templateUrl: './menu-demo.html',
  styleUrls: ['./component-demo.scss', './menu-demo.scss'],
})
export class MenuDemo {
  protected readonly status = signal('Choose an action.');
  protected readonly items: AvMenuItem[] = [
    { label: 'New document', command: () => this.status.set('Untitled document created (demo).') },
    { label: 'Refresh', command: () => this.status.set('Workspace refreshed (demo).') },
    { separator: true },
    { label: 'Archive', disabled: true },
  ];
  protected readonly groups: AvMenuItem[] = [
    { label: 'Workspace', items: this.items },
    {
      label: 'Documentation',
      items: [
        { label: 'Dock', routerLink: '/dock' },
        { label: 'ContextMenu', routerLink: '/context-menu' },
        { label: 'Angular docs ↗', url: 'https://angular.dev', target: '_blank' },
      ],
    },
  ];
  protected readonly account: AvMenuItem[] = [
    {
      label: 'Inbox',
      badge: 3,
      command: () => this.status.set('You have 3 unread messages (demo).'),
    },
    {
      label: 'Favorites',
      badge: 12,
      command: () => this.status.set('You have 12 saved favorites (demo).'),
    },
  ];
  protected readonly snippet = `import { AvMenu, AvMenuItem } from 'avero-ui';

items: AvMenuItem[] = [
  { label: 'New', command: () => this.createDocument() },
  { separator: true },
  { label: 'Dock', routerLink: '/dock' }
];

<av-menu [model]="items" ariaLabel="Workspace" />
<av-menu #menu [model]="items" [popup]="true" />
<button (click)="menu.toggle($event)" aria-haspopup="menu"
  [attr.aria-expanded]="menu.visible()" [attr.aria-controls]="menu.inputId()">
  Actions
</button>`;
}
