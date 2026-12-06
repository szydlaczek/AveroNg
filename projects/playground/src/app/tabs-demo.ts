import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvTabs, AvTabList, AvTab, AvTabPanels, AvTabPanel, AvTabValue } from 'avero-ui/tabs';
import { AvButton } from 'avero-ui/button';
import { AvInput } from 'avero-ui/input';

@Component({
  selector: 'app-tabs-demo',
  imports: [RouterLink, AvTabs, AvTabList, AvTab, AvTabPanels, AvTabPanel, AvButton, AvInput],
  templateUrl: './tabs-demo.html',
  styleUrls: ['./component-demo.scss', './tabs-demo.scss'],
})
export class TabsDemo {
  protected readonly active = signal<AvTabValue | null>('overview');
  protected readonly sections = [
    {
      value: 'overview',
      title: 'Overview',
      icon: '◈',
      heading: 'A place for every idea',
      text: 'Keep your project details, team and activity together. Switch tabs to explore your workspace.',
    },
    {
      value: 'team',
      title: 'Team',
      icon: '◎',
      heading: 'Better together',
      text: 'Bring design, engineering and product into one shared workspace.',
    },
    {
      value: 'activity',
      title: 'Activity',
      icon: '↗',
      heading: 'See what is moving',
      text: 'Your project was updated today. The latest designs are ready for review.',
    },
  ];
  protected readonly months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  protected readonly snippet = `<av-tabs inputId="workspace" [(value)]="active">
  <av-tab-list ariaLabel="Workspace">
    <av-tab value="overview">Overview</av-tab>
    <av-tab value="settings">Settings</av-tab>
  </av-tab-list>
  <av-tab-panels>
    <av-tab-panel value="overview">Project overview</av-tab-panel>
    <av-tab-panel value="settings" lazy>
      <ng-template #content>
        <input avInput aria-label="Project name" />
      </ng-template>
    </av-tab-panel>
  </av-tab-panels>
</av-tabs>`;
}
