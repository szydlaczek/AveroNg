import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvImageCompare } from 'avero-ui/image-compare';

@Component({
  selector: 'app-image-compare-demo',
  imports: [AvImageCompare, AvButton, RouterLink],
  templateUrl: './image-compare-demo.html',
  styleUrls: ['./component-demo.scss', './image-compare-demo.scss'],
})
export class ImageCompareDemo {
  protected readonly before = 'https://primefaces.org/cdn/primevue/images/compare/island1.jpg';
  protected readonly after = 'https://primefaces.org/cdn/primevue/images/compare/island2.jpg';
  protected readonly position = signal(50);
  protected readonly disabled = signal(false);
  protected readonly example = `import { AvImageCompare } from 'avero-ui';

<av-image-compare [(value)]="position" ariaLabel="Compare island images">
  <ng-template #left>
    <img src="before.jpg" alt="Island before editing" />
  </ng-template>
  <ng-template #right>
    <img src="after.jpg" alt="Island after editing" />
  </ng-template>
</av-image-compare>

/* Apply the same dimensions to both images. */
img { width: 100%; height: 100%; object-fit: cover; }`;
}
