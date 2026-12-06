import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvTieredMenu, AvTieredMenuItem } from 'avero-ui/tiered-menu';

@Component({
  selector: 'app-tiered-menu-demo',
  imports: [AvTieredMenu, AvButton, RouterLink],
  templateUrl: './tiered-menu-demo.html',
  styleUrls: ['./component-demo.scss', './tiered-menu-demo.scss'],
})
export class TieredMenuDemo {
  protected readonly status = signal('Choose an action from a menu.');
  private action(label: string): AvTieredMenuItem {
    return { label, command: () => this.status.set(`${label} selected (demo).`) };
  }
  protected readonly items: AvTieredMenuItem[] = [
    {
      label: 'File',
      items: [
        {
          label: 'New',
          items: [this.action('Document'), this.action('Spreadsheet'), this.action('Presentation')],
        },
        this.action('Open'),
        { ...this.action('Export'), items: [this.action('PDF'), this.action('Image')] },
      ],
    },
    {
      label: 'Edit',
      items: [
        { ...this.action('Copy'), shortcut: 'Ctrl C' },
        { ...this.action('Paste'), shortcut: 'Ctrl V' },
      ],
    },
    { label: 'Share', badge: 3, items: [this.action('Link'), this.action('Email')] },
    { separator: true },
    { label: 'Archive', disabled: true },
    this.action('Print'),
  ];
  protected readonly navigation: AvTieredMenuItem[] = [
    {
      label: 'Components',
      items: [
        { label: 'PanelMenu', routerLink: '/panel-menu' },
        { label: 'Buttons', routerLink: '/button', fragment: 'basic' },
      ],
    },
    {
      label: 'Resources',
      items: [{ label: 'Angular ↗', url: 'https://angular.dev', target: '_blank' }],
    },
    this.action('Help'),
  ];
  protected readonly snippet = `import { AvTieredMenu, AvTieredMenuItem } from 'avero-ui';

items: AvTieredMenuItem[] = [{
  label: 'File',
  items: [{ label: 'New', command: () => this.createFile() }]
}];

<av-tiered-menu [model]="items" ariaLabel="File actions" />
<button (click)="menu.toggle($event)">Actions</button>
<av-tiered-menu #menu [model]="items" [popup]="true" />`;
}
