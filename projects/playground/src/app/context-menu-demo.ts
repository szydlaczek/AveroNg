import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvContextMenu, AvContextMenuItem } from 'avero-ui/context-menu';

@Component({
  selector: 'app-context-menu-demo',
  imports: [AvContextMenu, AvButton, RouterLink],
  templateUrl: './context-menu-demo.html',
  styleUrls: ['./component-demo.scss', './context-menu-demo.scss'],
})
export class ContextMenuDemo {
  protected readonly status = signal('No action selected.');
  protected readonly globalEnabled = signal(false);
  protected readonly selected = signal('');
  protected readonly files = ['Brand guidelines.pdf', 'Homepage.fig', 'Project notes.md'];
  protected readonly items: AvContextMenuItem[] = [
    { label: 'Open', command: () => this.status.set('Open selected') },
    {
      label: 'Share',
      items: [
        { label: 'Copy link', command: () => this.status.set('Copy link selected (demo)') },
        {
          label: 'Export',
          items: [
            { label: 'PDF', command: () => this.status.set('Export PDF selected (demo)') },
            { label: 'Image', command: () => this.status.set('Export image selected (demo)') },
          ],
        },
      ],
    },
    { separator: true },
    { label: 'Breadcrumb', routerLink: '/breadcrumb' },
    { label: 'Angular documentation ↗', url: 'https://angular.dev', target: '_blank' },
    { label: 'Delete', disabled: true },
  ];
  protected readonly fileItems: AvContextMenuItem[] = [
    {
      label: 'Preview',
      badge: 'File',
      command: () => this.status.set(`Preview: ${this.selected()}`),
    },
    { label: 'Download', command: () => this.status.set(`Download: ${this.selected()} (demo)`) },
    { separator: true },
    { label: 'Archive', command: () => this.status.set(`Archive: ${this.selected()} (demo)`) },
  ];
  protected openFile(event: Event, file: string, menu: AvContextMenu): void {
    this.selected.set(file);
    if (event instanceof MouseEvent || event instanceof KeyboardEvent) menu.show(event);
  }
  protected readonly snippet = `import { AvContextMenu, AvContextMenuItem } from 'avero-ui';

items: AvContextMenuItem[] = [
  { label: 'Open', command: () => this.open() },
  { label: 'Export', items: [{ label: 'PDF', command: () => this.exportPdf() }] },
  { separator: true },
  { label: 'Disabled action', disabled: true }
];

<div #target tabindex="0" aria-haspopup="menu">Right-click here</div>
<av-context-menu [target]="target" [model]="items" />`;
  protected readonly customSnippet = `<av-context-menu #menu [model]="items">
  <ng-template #item let-item>
    <strong>{{ item.label }}</strong>
    <small>{{ item.badge }}</small>
  </ng-template>
</av-context-menu>

<!-- Call menu.show(event) from a contextmenu or keyboard handler. -->`;
}
