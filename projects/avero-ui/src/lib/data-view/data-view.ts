import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  Directive,
  inject,
  input,
  linkedSignal,
  model,
  output,
  TemplateRef,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

export type AvDataViewLayout = 'list' | 'grid';
export interface AvDataViewPageEvent {
  page: number;
  rows: number;
  first: number;
}
export interface AvDataViewItemContext<T> {
  $implicit: T;
  index: number;
  layout: AvDataViewLayout;
}

/** The collection binding provides type inference for template variables. */
@Directive({ selector: 'ng-template[avDataViewItem]', standalone: true })
export class AvDataViewItem<T> {
  readonly avDataViewItem = input.required<readonly T[]>();
  readonly template = inject<TemplateRef<AvDataViewItemContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: AvDataViewItem<T>,
    context: unknown,
  ): context is AvDataViewItemContext<T> {
    return true;
  }
}

@Component({
  selector: 'av-data-view',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './data-view.html',
  styleUrl: './data-view.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvDataView<T> {
  readonly value = input<readonly T[]>([]);
  readonly label = input('Items');
  readonly layout = model<AvDataViewLayout>('list');
  readonly showLayoutOptions = input(true, { transform: booleanAttribute });
  readonly paginator = input(false, { transform: booleanAttribute });
  readonly rows = input(6);
  readonly loading = input(false, { transform: booleanAttribute });
  readonly emptyMessage = input('No items found.');
  readonly onPage = output<AvDataViewPageEvent>();
  readonly trackBy = input<(index: number, item: T) => unknown>((_index, item) => item);
  protected readonly item = contentChild<AvDataViewItem<T>>(AvDataViewItem);
  protected readonly pageSize = computed(() =>
    Number.isFinite(this.rows()) ? Math.max(1, Math.floor(this.rows())) : 6,
  );
  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.value().length / this.pageSize())),
  );
  protected readonly page = linkedSignal({
    source: () => ({ value: this.value(), rows: this.pageSize(), paginator: this.paginator() }),
    computation: () => 0,
  });
  protected readonly first = computed(() => (this.paginator() ? this.page() * this.pageSize() : 0));
  protected readonly visible = computed(() =>
    this.paginator()
      ? this.value().slice(this.first(), this.first() + this.pageSize())
      : this.value(),
  );
  protected readonly last = computed(() => this.first() + this.visible().length);
  protected changeLayout(layout: AvDataViewLayout): void {
    if (!this.loading() && this.layout() !== layout) this.layout.set(layout);
  }
  protected go(page: number): void {
    if (this.loading() || page < 0 || page >= this.pageCount() || page === this.page()) return;
    this.page.set(page);
    this.onPage.emit({ page, rows: this.pageSize(), first: this.first() });
  }
}
