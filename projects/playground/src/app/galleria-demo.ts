import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvGalleria, AvGalleriaPosition } from 'avero-ui/galleria';

@Component({
  selector: 'app-galleria-demo',
  imports: [AvGalleria, AvButton, RouterLink],
  templateUrl: './galleria-demo.html',
  styleUrls: ['./component-demo.scss', './galleria-demo.scss'],
})
export class GalleriaDemo {
  protected readonly images = Array.from({ length: 8 }, (_, index) => ({
    itemImageSrc: `https://primefaces.org/cdn/primeng/images/galleria/galleria${index + 1}.jpg`,
    thumbnailImageSrc: `https://primefaces.org/cdn/primeng/images/galleria/galleria${index + 1}s.jpg`,
    alt: `Travel photograph ${index + 1}`,
    title: `A different perspective · ${String(index + 1).padStart(2, '0')}`,
  }));
  protected readonly responsive = [
    { breakpoint: '900px', numVisible: 4 },
    { breakpoint: '600px', numVisible: 3 },
  ];
  protected readonly position = signal<AvGalleriaPosition>('bottom');
  protected readonly positions: AvGalleriaPosition[] = ['bottom', 'top', 'left', 'right'];
  protected readonly active = signal(0);
  protected readonly fullscreen = signal(false);
  protected readonly selected = signal(0);
  protected open(index: number): void {
    this.selected.set(index);
    this.fullscreen.set(true);
  }
  protected readonly example = `import { AvGalleria } from 'avero-ui';

<av-galleria [value]="images" [numVisible]="5"
  [responsiveOptions]="responsiveOptions" [(activeIndex)]="activeIndex"
  showItemNavigators circular ariaLabel="Travel photographs">
  <ng-template #item let-image>
    <img [src]="image.itemImageSrc" [alt]="image.alt" />
  </ng-template>
  <ng-template #thumbnail let-image>
    <img [src]="image.thumbnailImageSrc" alt="" />
  </ng-template>
  <ng-template #caption let-image>{{ image.title }}</ng-template>
</av-galleria>`;
}
