import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvImage } from 'avero-ui/image';

@Component({
  selector: 'app-image-demo',
  imports: [AvImage, RouterLink],
  templateUrl: './image-demo.html',
  styleUrls: ['./component-demo.scss', './image-demo.scss'],
})
export class ImageDemo {
  protected readonly coast = 'https://primefaces.org/cdn/primeng/images/galleria/galleria1.jpg';
  protected readonly palms = 'https://primefaces.org/cdn/primeng/images/galleria/galleria3.jpg';
  protected readonly example = `import { AvImage } from 'avero-ui';

<av-image src="landscape.jpg" alt="Coastline at sunset" width="320" />

<av-image src="thumbnail.jpg" previewSrc="landscape.jpg"
  alt="Coastline at sunset" width="320" preview />

<av-image src="landscape.jpg" alt="Coastline at sunset" preview>
  <ng-template #indicator><span>View image</span></ng-template>
  <ng-template #image>
    <img src="thumbnail.jpg" alt="Coastline at sunset" width="320" />
  </ng-template>
  <ng-template #preview>
    <img src="landscape.jpg" alt="Coastline at sunset"
      style="width: 100%; height: 100%; object-fit: contain" />
  </ng-template>
</av-image>`;
}
