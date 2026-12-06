import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvDialog } from 'avero-ui/dialog';
import { AvDock, AvDockItem, AvDockPosition } from 'avero-ui/dock';

@Component({
  selector: 'app-dock-demo',
  imports: [AvDock, AvDialog, AvButton, RouterLink],
  templateUrl: './dock-demo.html',
  styleUrls: ['./component-demo.scss', './dock-demo.scss'],
})
export class DockDemo {
  protected readonly position = signal<AvDockPosition>('bottom');
  protected readonly positions: AvDockPosition[] = ['bottom', 'top', 'left', 'right'];
  protected readonly windowVisible = signal(false);
  protected readonly application = signal('Files');
  protected readonly selectedFile = signal('');
  protected readonly files = [
    {
      name: 'Project notes.md',
      content: 'Review the navigation, test keyboard access and prepare the next release.',
    },
    {
      name: 'Design guidelines.txt',
      content: 'Use clear labels, visible focus indicators and sufficient color contrast.',
    },
    {
      name: 'Release checklist.txt',
      content: 'Build the library, verify the playground and run the accessibility checks.',
    },
  ];
  protected openApplication(name: string, event: MouseEvent): void {
    // Capture the launcher as the dialog return-focus target, including pointer activation.
    (event.currentTarget as HTMLElement | null)?.focus();
    this.application.set(name);
    this.windowVisible.set(true);
  }
  protected readonly items: AvDockItem[] = [
    {
      label: 'Files',
      command: ({ originalEvent }) => this.openApplication('Files', originalEvent),
    },
    {
      label: 'Messages',
      command: ({ originalEvent }) => this.openApplication('Messages', originalEvent),
    },
    {
      label: 'Calendar',
      command: ({ originalEvent }) => this.openApplication('Calendar', originalEvent),
    },
    { label: 'Settings', disabled: true },
  ];
  protected readonly symbols: Record<string, string> = {
    Files: '▤',
    Messages: '✉',
    Calendar: '▦',
    Settings: '⚙',
  };
  protected readonly links: AvDockItem[] = [
    { label: 'Breadcrumb', routerLink: '/breadcrumb' },
    { label: 'ContextMenu', routerLink: '/context-menu' },
    { label: 'Angular docs ↗', url: 'https://angular.dev', target: '_blank' },
  ];
  protected readonly snippet = `import { AvDock, AvDockItem } from 'avero-ui';

items: AvDockItem[] = [
  { label: 'Files', command: () => this.openFiles() },
  { label: 'Settings', disabled: true }
];

<av-dock [model]="items" position="bottom" ariaLabel="Applications" />`;
}
