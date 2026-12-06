import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvAccordion, AvAccordionPanel, AvAccordionHeader, AvAccordionContent, AvAccordionLazy, AvAccordionValue } from 'avero-ui/accordion';
import { AvButton } from 'avero-ui/button';
import { AvInput } from 'avero-ui/input';

@Component({
  selector: 'app-accordion-demo',
  imports: [
    RouterLink,
    AvAccordion,
    AvAccordionPanel,
    AvAccordionHeader,
    AvAccordionContent,
    AvAccordionLazy,
    AvButton,
    AvInput,
  ],
  templateUrl: './accordion-demo.html',
  styleUrls: ['./component-demo.scss', './accordion-demo.scss'],
})
export class AccordionDemo {
  protected readonly active = signal<AvAccordionValue>('getting-started');
  protected readonly multiple = signal<AvAccordionValue>(['design', 'development']);
  protected readonly disabled = signal(false);
  protected readonly event = signal('Getting started is open.');
  protected readonly extra = signal(false);
  protected readonly sections = [
    {
      key: 'design',
      title: 'Design',
      count: '03',
      text: 'Define the visual direction, explore layouts and create a shared component language.',
    },
    {
      key: 'development',
      title: 'Development',
      count: '08',
      text: 'Build reusable components, connect your data and validate behavior with automated tests.',
    },
    {
      key: 'delivery',
      title: 'Delivery',
      count: '02',
      text: 'Review the release, publish the application and gather feedback from your team.',
    },
  ];
  protected readonly snippet = `<av-accordion inputId="faq" [(value)]="active" [multiple]="false">
  <av-accordion-panel value="setup">
    <av-accordion-header>Getting started</av-accordion-header>
    <av-accordion-content>Your content goes here.</av-accordion-content>
  </av-accordion-panel>
  <av-accordion-panel value="settings">
    <av-accordion-header>Settings</av-accordion-header>
    <av-accordion-content>
      <ng-template avAccordionLazy>
        <app-settings />
      </ng-template>
    </av-accordion-content>
  </av-accordion-panel>
</av-accordion>`;
}
