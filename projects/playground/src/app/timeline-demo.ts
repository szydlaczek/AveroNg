import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvTimeline, AvTimelineContent, AvTimelineOpposite, AvTimelineMarker, AvTimelineAlign, AvTimelineLayout } from 'avero-ui/timeline';
import { AvButton } from 'avero-ui/button';
@Component({
  selector: 'app-timeline-demo',
  imports: [
    FormsModule,
    RouterLink,
    AvTimeline,
    AvTimelineContent,
    AvTimelineOpposite,
    AvTimelineMarker,
    AvButton,
  ],
  templateUrl: './timeline-demo.html',
  styleUrls: ['./component-demo.scss', './timeline-demo.scss'],
})
export class TimelineDemo {
  protected readonly events = [
    {
      id: 1,
      status: 'Ordered',
      date: 'September 18 · 09:30',
      description: 'Your order has been confirmed.',
      symbol: '✓',
      color: '#0f766e',
    },
    {
      id: 2,
      status: 'Processing',
      date: 'September 18 · 11:00',
      description: 'Your items are being prepared for dispatch.',
      symbol: '⋯',
      color: '#987044',
    },
    {
      id: 3,
      status: 'Shipped',
      date: 'September 19 · 08:15',
      description: 'Your package is on its way.',
      symbol: '↗',
      color: '#526b87',
    },
    {
      id: 4,
      status: 'Delivered',
      date: 'September 20 · 14:20',
      description: 'Your package has arrived. Enjoy your order!',
      symbol: '✓',
      color: '#0f766e',
    },
  ];
  protected readonly layout = signal<AvTimelineLayout>('vertical');
  protected readonly align = signal<AvTimelineAlign>('alternate');
  protected readonly empty = signal(false);
  protected readonly selected = signal('Select an event to view its details.');
  protected readonly trackEvent = (_index: number, event: { id: number }) => event.id;
  protected readonly snippet = `<av-timeline [value]="events" align="alternate" label="Order history">
  <ng-template [avTimelineContent]="events" let-event let-index="index">
    <h3>{{ event.status }}</h3>
    <p>{{ event.description }}</p>
  </ng-template>
  <ng-template [avTimelineOpposite]="events" let-event>
    {{ event.date }}
  </ng-template>
  <ng-template [avTimelineMarker]="events" let-event>
    <span class="custom-marker">{{ event.symbol }}</span>
  </ng-template>
</av-timeline>`;
}
