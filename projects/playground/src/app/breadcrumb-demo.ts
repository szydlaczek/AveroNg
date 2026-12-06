import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvBreadcrumb, AvBreadcrumbItem } from 'avero-ui/breadcrumb';

@Component({
  selector: 'app-breadcrumb-demo',
  imports: [AvBreadcrumb, RouterLink],
  templateUrl: './breadcrumb-demo.html',
  styleUrls: ['./component-demo.scss'],
})
export class BreadcrumbDemo {
  protected readonly home: AvBreadcrumbItem = { label: 'Home', routerLink: '/input' };
  protected readonly items: AvBreadcrumbItem[] = [
    { label: 'Components', routerLink: '/button' },
    { label: 'Menu' },
    { label: 'Breadcrumb' },
  ];
  protected readonly links: AvBreadcrumbItem[] = [
    { label: 'FileUpload', routerLink: '/file-upload' },
    { label: 'Angular ↗', url: 'https://angular.dev', target: '_blank' },
    { label: 'Breadcrumb' },
  ];
  protected readonly selection = signal('Select a folder to run its command.');
  protected readonly folders: AvBreadcrumbItem[] = [
    { label: 'Workspace', command: () => this.selection.set('Workspace selected') },
    { label: 'Archive', disabled: true, command: () => this.selection.set('Archive selected') },
    { label: 'Projects', command: () => this.selection.set('Projects selected') },
    { label: 'Website' },
  ];
  protected readonly snippet = `import { AvBreadcrumb, AvBreadcrumbItem } from 'avero-ui';

home: AvBreadcrumbItem = { label: 'Home', routerLink: '/' };
items: AvBreadcrumbItem[] = [
  { label: 'Projects', routerLink: '/projects' },
  { label: 'Website' }
];

<av-breadcrumb [home]="home" [model]="items" />`;
  protected readonly templateSnippet = `<av-breadcrumb [model]="items">
  <ng-template #item let-item let-last="last">
    <span>{{ item.label }}</span>
    @if (last) { <small>Current</small> }
  </ng-template>
  <ng-template #separator>/</ng-template>
</av-breadcrumb>`;
}
