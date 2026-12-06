import { Component, computed, signal } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvDataView, AvDataViewItem, AvDataViewLayout, AvDataViewPageEvent } from 'avero-ui/data-view';
import { AvInput } from 'avero-ui/input';
@Component({
  selector: 'app-data-view-demo',
  imports: [AvDataView, AvDataViewItem, AvButton, AvInput, FormsModule, RouterLink, CurrencyPipe],
  templateUrl: './data-view-demo.html',
  styleUrls: ['./component-demo.scss', './data-view-demo.scss'],
})
export class DataViewDemo {
  protected readonly products = [
    {
      id: 1,
      name: 'Studio headphones',
      category: 'Audio',
      price: 129,
      symbol: '♫',
      color: '#e4eeeb',
      stock: true,
    },
    {
      id: 2,
      name: 'Everyday backpack',
      category: 'Travel',
      price: 89,
      symbol: '▱',
      color: '#f4ebdf',
      stock: true,
    },
    {
      id: 3,
      name: 'Desk lamp',
      category: 'Workspace',
      price: 59,
      symbol: '◒',
      color: '#e7eaf4',
      stock: true,
    },
    {
      id: 4,
      name: 'Ceramic mug',
      category: 'Home',
      price: 24,
      symbol: '◡',
      color: '#f3e5e1',
      stock: false,
    },
    {
      id: 5,
      name: 'Pocket notebook',
      category: 'Workspace',
      price: 18,
      symbol: '▤',
      color: '#e8eddf',
      stock: true,
    },
    {
      id: 6,
      name: 'Wireless speaker',
      category: 'Audio',
      price: 79,
      symbol: '◎',
      color: '#e4eaf0',
      stock: true,
    },
    {
      id: 7,
      name: 'Travel bottle',
      category: 'Travel',
      price: 32,
      symbol: '▯',
      color: '#efe5ed',
      stock: true,
    },
    {
      id: 8,
      name: 'Desk organizer',
      category: 'Workspace',
      price: 45,
      symbol: '▦',
      color: '#eae5db',
      stock: false,
    },
  ];
  protected readonly search = signal('');
  protected readonly sort = signal('name');
  protected readonly layout = signal<AvDataViewLayout>('list');
  protected readonly loading = signal(false);
  protected readonly empty = signal(false);
  protected readonly event = signal('Switch layout or change page to see events.');
  protected readonly selected = signal('No product selected.');
  protected readonly visible = computed(() => {
    if (this.empty()) return [];
    const query = this.search().trim().toLowerCase();
    return this.products
      .filter((item) => `${item.name} ${item.category}`.toLowerCase().includes(query))
      .sort((a, b) => (this.sort() === 'price' ? a.price - b.price : a.name.localeCompare(b.name)));
  });
  protected readonly trackProduct = (_index: number, item: { id: number }) => item.id;
  protected readonly sections = ['Overview', 'Templates', 'Usage'];
  protected pageChanged(event: AvDataViewPageEvent): void {
    this.event.set(`Page ${event.page + 1}, ${event.rows} items per page.`);
  }
  protected readonly example = `<av-data-view [value]="products" paginator [rows]="6"
  [(layout)]="layout" (onPage)="pageChanged($event)">
  <ng-template [avDataViewItem]="products" let-product let-layout="layout">
    <article [class.card]="layout === 'grid'">
      <h3>{{ product.name }}</h3>
      <p>{{ product.price }}</p>
    </article>
  </ng-template>
</av-data-view>`;
}
