import { Component, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvDialogService, AvDynamicDialogConfig, AvDynamicDialogRef } from 'avero-ui/dynamic-dialog';

interface Product {
  name: string;
  description: string;
  price: number;
  symbol: string;
}
const products: Product[] = [
  { name: 'Studio headphones', description: 'A little space to focus.', price: 129, symbol: '♫' },
  { name: 'Everyday notebook', description: 'For ideas worth keeping.', price: 18, symbol: '▤' },
  { name: 'Desk lamp', description: 'A warmer corner to work in.', price: 64, symbol: '☀' },
];

@Component({
  selector: 'app-product-picker',
  imports: [AvButton],
  template: `
    <p class="intro">{{ config.data?.message ?? 'Choose something for your workspace.' }}</p>
    <div class="products">
      @for (product of products; track product.name) {
        <div class="product">
          <span class="product-icon" aria-hidden="true">{{ product.symbol }}</span>
          <div class="product-info">
            <h3>{{ product.name }}</h3>
            <p>{{ product.description }}</p>
            <strong>&#36;{{ product.price }}</strong>
          </div>
          <button
            avButton
            variant="secondary"
            avSize="sm"
            [attr.aria-label]="'Select ' + product.name"
            (click)="ref.close(product)"
          >
            Select
          </button>
        </div>
      }
    </div>
    <div class="dialog-actions">
      <button avButton variant="ghost" (click)="ref.close()">Cancel</button>
    </div>
  `,
  styleUrl: './dynamic-dialog-content.scss',
})
export class ProductPicker {
  protected readonly config = inject(AvDynamicDialogConfig<{ message: string }>);
  protected readonly ref = inject(AvDynamicDialogRef<Product>);
  protected readonly products = products;
}

@Component({
  selector: 'app-product-details',
  imports: [AvButton],
  template: `
    <span class="product-icon large" aria-hidden="true">{{ product().symbol }}</span>
    <h3>{{ product().name }}</h3>
    <p>{{ product().description }}</p>
    <p>
      Quantity: <strong>{{ quantity() }}</strong> · Total:
      <strong>&#36;{{ product().price * quantity() }}</strong>
    </p>
    <div class="dialog-actions">
      <button avButton variant="secondary" (click)="ref.close()">Cancel</button
      ><button avButton data-default-focus (click)="ref.close(product().name)">
        Add to workspace
      </button>
    </div>
  `,
  styleUrl: './dynamic-dialog-content.scss',
})
export class ProductDetails {
  readonly product = input.required<Product>();
  readonly quantity = input(1);
  protected readonly ref = inject(AvDynamicDialogRef<string>);
}

@Component({
  selector: 'app-dynamic-dialog-demo',
  imports: [RouterLink, AvButton],
  providers: [AvDialogService],
  templateUrl: './dynamic-dialog-demo.html',
  styleUrls: ['./component-demo.scss', './dynamic-dialog-demo.scss'],
})
export class DynamicDialogDemo {
  private readonly dialogs = inject(AvDialogService);
  protected readonly selected = signal<Product | undefined>(undefined);
  protected readonly status = signal('Your next workspace favorite is waiting.');
  protected readonly snippet = `import { inject } from '@angular/core';
import { AvDialogService } from 'avero-ui';

// Add AvDialogService to this page's providers for automatic cleanup.
private readonly dialogs = inject(AvDialogService);

show() {
  const ref = this.dialogs.open<ProductPicker, { message: string }, Product>(
    ProductPicker, {
      header: 'Choose a product',
      width: '640px',
      breakpoints: { '768px': '92vw' },
      data: { message: 'Make yourself at home.' },
    },
  );
  ref.onClose.subscribe(product => {
    if (product) this.selected.set(product);
  });
}`;
  protected readonly contentSnippet = `// Inside the dynamically loaded component:
readonly config = inject(AvDynamicDialogConfig<{ message: string }>);
readonly ref = inject(AvDynamicDialogRef<Product>);

select(product: Product) {
  this.ref.close(product);
}`;
  protected readonly inputSnippet = `// ProductDetails declares product = input.required<Product>()
// and quantity = input(1).
this.dialogs.open(ProductDetails, {
  header: 'Product details',
  inputValues: { product: selectedProduct, quantity: 2 },
  maximizable: true,
});`;

  protected openPicker(customized = false): void {
    const ref = this.dialogs.open<ProductPicker, { message: string }, Product>(ProductPicker, {
      header: customized ? 'Find your next favorite' : 'Choose a product',
      width: customized ? '720px' : '560px',
      breakpoints: { '768px': '92vw' },
      maximizable: customized,
      dismissableMask: customized,
      position: customized ? 'top' : 'center',
      data: {
        message: customized
          ? 'More room to explore. Expand the dialog or click outside to close.'
          : 'Thoughtful essentials for your everyday workspace.',
      },
    });
    ref.onClose.subscribe((product) => {
      if (product) this.selected.set(product);
      this.status.set(
        product
          ? `${product.name} selected — $${product.price}.`
          : 'Selection cancelled. Your workspace is unchanged.',
      );
    });
  }

  protected openDetails(): void {
    this.dialogs
      .open<ProductDetails, unknown, string>(ProductDetails, {
        header: 'Product details',
        inputValues: { product: this.selected() ?? products[0], quantity: 2 },
        width: '520px',
        breakpoints: { '640px': '92vw' },
      })
      .onClose.subscribe((name) =>
        this.status.set(name ? `${name} added to this demo workspace.` : 'Details closed.'),
      );
  }
}
