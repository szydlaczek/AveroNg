import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvOrganizationChart, AvOrganizationChartNode, AvOrganizationChartNodeTemplate, AvOrganizationChartSelection, AvOrganizationChartSelectionMode } from 'avero-ui/organization-chart';

interface Person {
  title: string;
  initials: string;
}
@Component({
  selector: 'app-organization-chart-demo',
  imports: [RouterLink, AvButton, AvOrganizationChart, AvOrganizationChartNodeTemplate],
  templateUrl: './organization-chart-demo.html',
  styleUrls: ['./component-demo.scss', './organization-chart-demo.scss'],
})
export class OrganizationChartDemo {
  protected readonly nodes: AvOrganizationChartNode<Person>[] = [
    {
      key: 'ceo',
      label: 'Alex Morgan',
      type: 'person',
      data: { title: 'Chief Executive Officer', initials: 'AM' },
      style: { '--av-organization-chart-node-background': 'var(--av-primary-soft, #ecf6f2)' },
      children: [
        {
          key: 'product',
          label: 'Jamie Chen',
          type: 'person',
          data: { title: 'Head of Product', initials: 'JC' },
          children: [
            {
              key: 'design',
              label: 'Design',
              style: {
                '--av-organization-chart-node-background': 'var(--av-surface-hover, #f1edfb)',
              },
            },
            {
              key: 'research',
              label: 'Research',
              style: {
                '--av-organization-chart-node-background': 'var(--av-surface-hover, #f1edfb)',
              },
            },
          ],
        },
        {
          key: 'engineering',
          label: 'Sam Rivera',
          type: 'person',
          data: { title: 'Head of Engineering', initials: 'SR' },
          children: [
            {
              key: 'platform',
              label: 'Platform',
              style: { '--av-organization-chart-node-background': 'var(--av-info-soft, #edf4fc)' },
            },
            {
              key: 'applications',
              label: 'Applications',
              style: { '--av-organization-chart-node-background': 'var(--av-info-soft, #edf4fc)' },
            },
          ],
        },
      ],
    },
  ];
  protected readonly basic: AvOrganizationChartNode[] = [
    {
      key: 'company',
      label: 'Avero Studio',
      children: [
        {
          key: 'delivery',
          label: 'Delivery',
          children: [
            { key: 'web', label: 'Web' },
            { key: 'mobile', label: 'Mobile' },
          ],
        },
        { key: 'operations', label: 'Operations' },
      ],
    },
  ];
  protected readonly selection = signal<AvOrganizationChartSelection>(null);
  protected readonly selectionMode = signal<AvOrganizationChartSelectionMode>('single');
  protected readonly expanded = signal<readonly string[] | null>(null);
  protected readonly disabled = signal(false);
  protected readonly loading = signal(false);
  protected readonly empty = signal(false);
  protected readonly event = signal('Select a person or a team to inspect the organization.');
  protected modeChanged(value: string): void {
    this.selectionMode.set(value as AvOrganizationChartSelectionMode);
    this.selection.set(value === 'multiple' ? [] : null);
  }
  protected readonly snippet = `<av-organization-chart inputId="team" label="Our team" [value]="nodes"
  selectionMode="multiple" [(selection)]="selectedKeys" [(expandedKeys)]="expandedKeys"
  (onNodeSelect)="onSelect($event.node)">
  <ng-template [avOrganizationChartNode]="nodes" type="person" let-node>
    <strong>{{ node.label }}</strong>
    <span>{{ node.data?.title }}</span>
  </ng-template>
  <ng-template [avOrganizationChartNode]="nodes" let-node>
    {{ node.label }}
  </ng-template>
</av-organization-chart>`;
}
