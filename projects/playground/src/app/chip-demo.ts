import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvChip } from 'avero-ui/chip';

@Component({
  selector: 'app-chip-demo',
  imports: [AvChip, AvButton, RouterLink],
  templateUrl: './chip-demo.html',
  styleUrls: ['./component-demo.scss', './chip-demo.scss'],
})
export class ChipDemo {
  protected readonly thrillerVisible = signal(true);
  protected readonly personVisible = signal(true);
  protected readonly message = signal('');
  protected readonly people = [
    { name: 'Amy Elsner', image: 'amyelsner.png' },
    { name: 'Asiya Javayant', image: 'asiyajavayant.png' },
    { name: 'Onyama Limba', image: 'onyamalimba.png' },
  ];
  protected readonly imageRoot = 'https://primefaces.org/cdn/primeng/images/demo/avatar/';
  protected readonly example = `import { AvChip } from 'avero-ui';

<av-chip label="Action" />
<av-chip label="Thriller" removable [(visible)]="visible"
  (onRemove)="handleRemove($event)" />
<av-chip label="Amy Elsner" image="amy.jpg" />
<av-chip label="Favorite">
  <ng-template #icon><span>★</span></ng-template>
</av-chip>
<av-chip><strong>A</strong><span>AVERO</span></av-chip>`;
}
