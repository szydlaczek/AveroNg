import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvMegaMenu, AvMegaMenuAction, AvMegaMenuItem } from 'avero-ui/mega-menu';

@Component({
  selector: 'app-mega-menu-demo',
  imports: [AvMegaMenu, RouterLink],
  templateUrl: './mega-menu-demo.html',
  styleUrls: ['./component-demo.scss', './mega-menu-demo.scss'],
})
export class MegaMenuDemo {
  protected readonly status = signal('Choose an action from the menu.');
  private action(label: string, description?: string): AvMegaMenuAction {
    return { label, description, command: () => this.status.set(`${label} selected (demo).`) };
  }
  protected readonly items: AvMegaMenuItem[] = [
    {
      label: 'Workspace',
      items: [
        [
          {
            label: 'Projects',
            items: [
              this.action('Overview'),
              this.action('Create project'),
              this.action('Recent projects'),
            ],
          },
          { label: 'Resources', items: [this.action('Files'), this.action('Templates')] },
        ],
        [
          {
            label: 'Team',
            items: [
              this.action('Members'),
              this.action('Invitations'),
              { label: 'Permissions', disabled: true },
            ],
          },
          {
            label: 'Activity',
            items: [this.action('Updates'), { ...this.action('Inbox'), badge: 3 }],
          },
        ],
        [
          {
            label: 'Insights',
            items: [this.action('Analytics'), this.action('Reports'), this.action('Exports')],
          },
        ],
      ],
    },
    {
      label: 'Explore',
      items: [
        [
          {
            label: 'Design',
            items: [
              this.action('Components', 'Small pieces for better interfaces.'),
              this.action('Patterns', 'Ideas for your next project.'),
            ],
          },
        ],
        [
          {
            label: 'Learn',
            items: [
              this.action('Guides', 'Practical tips for your team.'),
              this.action('Examples', 'See components in action.'),
            ],
          },
        ],
      ],
    },
    { label: 'Help', command: () => this.status.set('Help selected (demo).') },
    { label: 'Admin', disabled: true },
  ];
  protected readonly navigation: AvMegaMenuItem[] = [
    {
      label: 'Documentation',
      items: [
        [
          {
            label: 'Menu',
            items: [
              { label: 'Menubar', routerLink: '/menubar' },
              { label: 'Menu', routerLink: '/menu' },
              { label: 'Dock', routerLink: '/dock' },
            ],
          },
        ],
        [
          {
            label: 'Get started',
            items: [
              { label: 'Installation', routerLink: '/installation' },
              { label: 'Buttons', routerLink: '/button', fragment: 'basic' },
              { label: 'Angular ↗', url: 'https://angular.dev', target: '_blank' },
            ],
          },
        ],
      ],
    },
  ];
  protected readonly snippet = `import { AvMegaMenu, AvMegaMenuItem } from 'avero-ui';

items: AvMegaMenuItem[] = [{
  label: 'Workspace',
  items: [
    [{ label: 'Projects', items: [
      { label: 'New project', command: () => this.createProject() }
    ] }],
    [{ label: 'Documentation', items: [
      { label: 'Menubar', routerLink: '/menubar' }
    ] }]
  ]
}];

<av-mega-menu [model]="items" ariaLabel="Workspace" />
<av-mega-menu [model]="items" orientation="vertical" />`;
}
