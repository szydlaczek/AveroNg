import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvPanelMenu, AvPanelMenuItem } from 'avero-ui/panel-menu';

@Component({
  selector: 'app-panel-menu-demo',
  imports: [AvPanelMenu, AvButton, RouterLink],
  templateUrl: './panel-menu-demo.html',
  styleUrls: ['./component-demo.scss', './panel-menu-demo.scss'],
})
export class PanelMenuDemo {
  protected readonly status = signal('Choose an action from a panel.');
  private action(label: string): AvPanelMenuItem {
    return { label, command: () => this.status.set(`${label} selected (demo).`) };
  }
  protected readonly items: AvPanelMenuItem[] = [
    {
      label: 'Files',
      items: [
        { label: 'Documents', items: [this.action('Projects'), this.action('Invoices')] },
        this.action('Images'),
        { separator: true },
        { label: 'Archive', disabled: true },
      ],
    },
    {
      label: 'Cloud',
      items: [this.action('Upload'), this.action('Download'), this.action('Sync')],
    },
    {
      label: 'Devices',
      items: [this.action('Phone'), this.action('Desktop'), this.action('Tablet')],
    },
  ];
  protected readonly multipleItems = this.items.map((item) => ({ ...item, expanded: true }));
  protected readonly controlled = signal<readonly AvPanelMenuItem[]>(this.items);
  protected setAll(expanded: boolean): void {
    const update = (items: readonly AvPanelMenuItem[]): AvPanelMenuItem[] =>
      items.map((item) => ({
        ...item,
        expanded: !!item.items && expanded,
        ...(item.items ? { items: update(item.items) } : {}),
      }));
    this.controlled.update(update);
  }
  protected readonly mail: AvPanelMenuItem[] = [
    {
      label: 'Mail',
      badge: 5,
      expanded: true,
      items: [
        { ...this.action('Compose'), shortcut: '⌘ N' },
        { ...this.action('Inbox'), badge: 5 },
        this.action('Sent'),
      ],
    },
    {
      label: 'Reports',
      items: [
        { ...this.action('Sales'), badge: 3 },
        { ...this.action('Products'), badge: 6 },
      ],
    },
    { label: 'Profile', items: [this.action('Settings'), this.action('Privacy')] },
  ];
  protected readonly navigation: AvPanelMenuItem[] = [
    {
      label: 'Components',
      expanded: true,
      items: [
        { label: 'Menubar', routerLink: '/menubar' },
        { label: 'MegaMenu', routerLink: '/mega-menu' },
        { label: 'Buttons', routerLink: '/button', fragment: 'basic' },
      ],
    },
    {
      label: 'External',
      items: [{ label: 'Angular ↗', url: 'https://angular.dev', target: '_blank' }],
    },
    { label: 'Help', command: () => this.status.set('Help selected (demo).') },
  ];
  protected readonly snippet = `import { AvPanelMenu, AvPanelMenuItem } from 'avero-ui';

items: AvPanelMenuItem[] = [{
  label: 'Files', expanded: true,
  items: [
    { label: 'New', command: () => this.createFile() },
    { label: 'Docs', routerLink: '/installation' }
  ]
}];

<av-panel-menu [model]="items" ariaLabel="Workspace" />
<av-panel-menu [(model)]="items" [multiple]="true" />`;
}
