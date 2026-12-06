import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvTree, AvTreeNode, AvTreeNodeTemplate } from 'avero-ui/tree';
import { AvButton } from 'avero-ui/button';
interface FileInfo {
  kind: string;
  size?: string;
}
@Component({
  selector: 'app-tree-demo',
  imports: [RouterLink, AvTree, AvTreeNodeTemplate, AvButton],
  templateUrl: './tree-demo.html',
  styleUrls: ['./component-demo.scss', './tree-demo.scss'],
})
export class TreeDemo {
  protected readonly nodes: AvTreeNode<FileInfo>[] = [
    {
      key: 'docs',
      label: 'Documents',
      data: { kind: 'Folder' },
      children: [
        {
          key: 'work',
          label: 'Work',
          data: { kind: 'Folder' },
          children: [
            { key: 'brief', label: 'Project brief.pdf', data: { kind: 'PDF', size: '240 KB' } },
            { key: 'budget', label: 'Budget.xlsx', data: { kind: 'Spreadsheet', size: '86 KB' } },
          ],
        },
        { key: 'notes', label: 'Notes.txt', data: { kind: 'Text', size: '4 KB' } },
      ],
    },
    {
      key: 'images',
      label: 'Images',
      data: { kind: 'Folder' },
      children: [
        { key: 'logo', label: 'Logo.svg', data: { kind: 'Vector', size: '12 KB' } },
        { key: 'cover', label: 'Cover.png', data: { kind: 'Image', size: '1.2 MB' } },
      ],
    },
    {
      key: 'archive',
      label: 'Archive',
      data: { kind: 'Folder' },
      disabled: true,
      children: [{ key: 'old', label: 'Old report.pdf', data: { kind: 'PDF' } }],
    },
  ];
  protected readonly selection = signal<string | null>(null);
  protected readonly expanded = signal<readonly string[]>(['docs']);
  protected readonly disabled = signal(false);
  protected readonly loading = signal(false);
  protected readonly empty = signal(false);
  protected readonly event = signal('Select a file or expand a folder.');
  protected readonly snippet = `<av-tree inputId="files" label="Project files" [value]="nodes"
  selectionMode="single" [(selection)]="selectedKey"
  [(expandedKeys)]="expandedKeys" [loading]="isLoading()"
  (onNodeSelect)="selected($event.node)"
  (onNodeExpand)="expanded($event.node)"
  (onNodeCollapse)="collapsed($event.node)">
  <ng-template [avTreeNode]="nodes" let-node let-expanded="expanded">
    <strong>{{ node.label }}</strong>
    <small>{{ node.data?.size }}</small>
  </ng-template>
</av-tree>`;
}
