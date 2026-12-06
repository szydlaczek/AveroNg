import { Component } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AvCarousel, AvCarouselResponsiveOptions } from 'avero-ui/carousel';

@Component({
  selector: 'app-carousel-demo',
  imports: [AvCarousel, NgTemplateOutlet, RouterLink],
  templateUrl: './carousel-demo.html',
  styleUrls: ['./component-demo.scss', './carousel-demo.scss'],
})
export class CarouselDemo {
  protected readonly products = [
    { name: 'Bamboo Watch', image: 'bamboo-watch.jpg', price: 65, status: 'In stock' },
    { name: 'Black Watch', image: 'black-watch.jpg', price: 72, status: 'In stock' },
    { name: 'Blue Band', image: 'blue-band.jpg', price: 79, status: 'Low stock' },
    { name: 'Blue T-Shirt', image: 'blue-t-shirt.jpg', price: 29, status: 'In stock' },
    { name: 'Bracelet', image: 'bracelet.jpg', price: 15, status: 'In stock' },
    { name: 'Brown Purse', image: 'brown-purse.jpg', price: 120, status: 'Out of stock' },
  ];
  protected readonly responsive: AvCarouselResponsiveOptions[] = [
    { breakpoint: '1199px', numVisible: 2, numScroll: 1 },
    { breakpoint: '767px', numVisible: 1, numScroll: 1 },
  ];
  protected readonly example = `import { AvCarousel } from 'avero-ui';

<av-carousel [value]="products" [numVisible]="3" [numScroll]="1"
  [responsiveOptions]="responsiveOptions" [circular]="true"
  ariaLabel="Featured products" (onPage)="onPageChange($event)">
  <ng-template #item let-product let-index="index">
    <img [src]="product.image" [alt]="product.name" />
    <h3>{{ product.name }}</h3>
  </ng-template>
</av-carousel>`;
}
