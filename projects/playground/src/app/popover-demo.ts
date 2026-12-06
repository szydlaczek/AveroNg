import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvPopover } from 'avero-ui/popover';

@Component({
  selector: 'app-popover-demo',
  imports: [RouterLink, AvButton, AvPopover],
  templateUrl: './popover-demo.html',
  styleUrls: ['./component-demo.scss', './popover-demo.scss'],
})
export class PopoverDemo {
  protected readonly members = [
    { name: 'Alex Morgan', initials: 'AM', role: 'Designer' },
    { name: 'Jamie Chen', initials: 'JC', role: 'Developer' },
    { name: 'Taylor Reed', initials: 'TR', role: 'Product manager' },
  ];
  protected readonly selected = signal(this.members[0]);
  protected readonly status = signal('Choose a teammate for your next project.');
  protected readonly products = [
    {
      name: 'Everyday notebook',
      category: 'Stationery',
      price: 18,
      symbol: '▤',
      detail: 'A place for sketches, lists and the next good idea.',
    },
    {
      name: 'Studio headphones',
      category: 'Audio',
      price: 129,
      symbol: '♫',
      detail: 'Make a little space for deep focus and your favorite sounds.',
    },
    {
      name: 'Desk lamp',
      category: 'Lighting',
      price: 64,
      symbol: '☀',
      detail: 'A warm glow for your everyday workspace.',
    },
  ];
  protected readonly product = signal(this.products[0]);
  protected readonly snippet = `import { AvPopover, AvButton } from 'avero-ui';

// Add AvPopover and AvButton to your component imports.`;
  protected readonly markup = `<button avButton (click)="panel.toggle($event)">Open details</button>
<av-popover #panel ariaLabel="Project details" width="360px">
  <h3>Design workspace</h3>
  <p>Your content goes here.</p>
  <button avButton (click)="panel.hide()">Done</button>
</av-popover>`;
  protected readonly templateMarkup = `<av-popover #panel ariaLabel="Quick actions">
  <ng-template #content let-close="close">
    <button avButton (click)="close()">Done</button>
  </ng-template>
</av-popover>`;
}
