import { afterNextRender, Component, computed, signal, DestroyRef, inject } from '@angular/core';
import { timer } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvTable, AvTableCell, AvTableColumn, AvTablePageEvent } from 'avero-ui/table';
import { AvButton } from 'avero-ui/button';
import { AvInput } from 'avero-ui/input';
interface Product {
  id: number;
  name: string;
  category: string;
  price: number;
  stock: boolean;
}
@Component({
  selector: 'app-table-demo',
  imports: [AvTable, AvTableCell, AvButton, AvInput, FormsModule, CurrencyPipe, RouterLink],
  templateUrl: './table-demo.html',
  styleUrls: ['./component-demo.scss', './table-demo.scss'],
})
export class TableDemo {
  private readonly destroyRef = inject(DestroyRef);
  protected readonly apiRecords = signal<Product[]>([]);
  protected readonly apiLoading = signal(false);
  protected readonly apiStatus = signal('');
  protected readonly apiColumns: AvTableColumn<Product>[] = [
    { field: 'name', header: 'Product' },
    { field: 'category', header: 'Category' },
    { field: 'price', header: 'Price', align: 'right' },
  ];
  constructor() {
    // The artificial API delay belongs to the interactive demo, not the SSR response.
    afterNextRender(() => this.loadPage({ page: 0, rows: 3, first: 0 }));
  }
  protected loadPage(event: AvTablePageEvent): void {
    this.apiLoading.set(true);
    this.apiStatus.set(`Loading page ${event.page + 1}…`);
    // Simulate an API response; the table receives only the requested page.
    timer(800)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.apiRecords.set(this.products.slice(event.first, event.first + event.rows));
        this.apiLoading.set(false);
        this.apiStatus.set(
          `Loaded page ${event.page + 1}. Total: ${this.products.length} records.`,
        );
      });
  }
  protected readonly apiTemplate = `<av-table [value]="records()" [columns]="columns" lazy paginator
  [rows]="3" [totalRecords]="totalRecords()" [loading]="isLoading()"
  (onPageChange)="loadPage($event)" />`;
  protected readonly apiExample = `async loadPage(event: AvTablePageEvent): Promise<void> {
  this.isLoading.set(true);
  this.error.set('');
  try {
    const response = await fetch(
      '/api/products?offset=' + event.first + '&limit=' + event.rows
    );
    if (!response.ok) throw new Error('Request failed');
    const result = await response.json();
    this.records.set(result.items);
    this.totalRecords.set(result.total);
  } catch {
    this.records.set([]);
    this.error.set('Could not load products. Please retry.');
  } finally {
    this.isLoading.set(false);
  }
}`;
  protected readonly products: Product[] = [
    { id: 1, name: 'Studio headphones', category: 'Audio', price: 129, stock: true },
    { id: 2, name: 'Everyday backpack', category: 'Travel', price: 89, stock: true },
    { id: 3, name: 'Desk lamp', category: 'Workspace', price: 59, stock: true },
    { id: 4, name: 'Ceramic mug', category: 'Home', price: 24, stock: false },
    { id: 5, name: 'Pocket notebook', category: 'Workspace', price: 18, stock: true },
    { id: 6, name: 'Wireless speaker', category: 'Audio', price: 79, stock: true },
    { id: 7, name: 'Travel bottle', category: 'Travel', price: 32, stock: true },
    { id: 8, name: 'Desk organizer', category: 'Workspace', price: 45, stock: false },
  ];
  protected readonly columns: AvTableColumn<Product>[] = [
    { field: 'name', header: 'Product', sortable: true },
    { field: 'category', header: 'Category', sortable: true },
    { field: 'price', header: 'Price', sortable: true, align: 'right' },
    { field: 'stock', header: 'Availability', sortable: true },
    { field: 'id', header: 'Actions', align: 'right' },
  ];
  protected readonly search = signal('');
  protected readonly loading = signal(false);
  protected readonly empty = signal(false);
  protected readonly striped = signal(true);
  protected readonly gridlines = signal(false);
  protected readonly size = signal<'sm' | 'md' | 'lg'>('md');
  protected readonly event = signal('Sort a column, change page or open a product.');
  protected readonly visible = computed(() =>
    this.empty()
      ? []
      : this.products.filter((product) =>
          `${product.name} ${product.category}`
            .toLowerCase()
            .includes(this.search().trim().toLowerCase()),
        ),
  );
  protected readonly trackProduct = (_index: number, product: Product) => product.id;
  protected readonly example = `import { AvTable, AvTableCell, AvTableColumn } from 'avero-ui';

columns: AvTableColumn<Product>[] = [
  { field: 'name', header: 'Product', sortable: true },
  { field: 'price', header: 'Price', sortable: true, align: 'right' }
];`;
  protected readonly template = `<av-table [value]="products" [columns]="columns" paginator [rows]="5"
  label="Products" (onSort)="sortChanged($event)" (onPage)="pageChanged($event)">
  <ng-template [avTableCell]="products" let-product let-column="column" let-value="value">
    @if (column.field === 'price') {
      {{ product.price | currency: 'USD' }}
    } @else {
      {{ value }}
    }
  </ng-template>
</av-table>`;
}
