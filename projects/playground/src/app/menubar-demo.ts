import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvMenubar, AvMenubarItem } from 'avero-ui/menubar';

@Component({
  selector: 'app-menubar-demo',
  imports: [AvMenubar, RouterLink],
  templateUrl: './menubar-demo.html',
  styleUrls: ['./component-demo.scss', './menubar-demo.scss'],
})
export class MenubarDemo {
  protected readonly status = signal('Choose a command from the menu.');
  protected readonly items: AvMenubarItem[] = [
    { label: 'Home', command: () => this.status.set('Home selected (demo).') },
    {
      label: 'Projects',
      items: [
        {
          label: 'New project',
          shortcut: '⌘ N',
          command: () => this.status.set('New project created (demo).'),
        },
        {
          label: 'Recent',
          items: [
            { label: 'Website', command: () => this.status.set('Website project opened (demo).') },
            {
              label: 'Design system',
              command: () => this.status.set('Design system opened (demo).'),
            },
          ],
        },
        { separator: true },
        { label: 'Archive', disabled: true },
      ],
    },
    {
      label: 'Messages',
      badge: 3,
      command: () => this.status.set('You have 3 unread messages (demo).'),
    },
    { label: 'Settings', disabled: true },
  ];
  protected readonly navigation: AvMenubarItem[] = [
    {
      label: 'Components',
      items: [
        { label: 'Menu', routerLink: '/menu' },
        { label: 'Dock', routerLink: '/dock' },
        { label: 'Buttons', routerLink: '/button', fragment: 'basic' },
      ],
    },
    { label: 'Installation', routerLink: '/installation' },
    { label: 'Angular ↗', url: 'https://angular.dev', target: '_blank' },
  ];
  protected readonly snippet = `import { AvMenubar, AvMenubarItem } from 'avero-ui';

items: AvMenubarItem[] = [
  { label: 'Home', routerLink: '/' },
  { label: 'Projects', items: [
    { label: 'New project', command: () => this.createProject() },
    { label: 'Archive', disabled: true }
  ] }
];

<av-menubar [model]="items" ariaLabel="Workspace">
  <ng-template #start><strong>Workspace</strong></ng-template>
  <ng-template #item let-item let-root="root">
    <span>{{ item.label }}</span>
  </ng-template>
  <ng-template #end><span>Alex Morgan</span></ng-template>
</av-menubar>`;
}
