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
  output,
  signal,
  TemplateRef,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
export interface AvTableColumn<T> {
  field: keyof T;
  header: string;
  sortable?: boolean;
  align?: 'left' | 'right' | 'center';
}
export interface AvTableSortEvent<T> {
  field: keyof T;
  order: 1 | -1;
}
export interface AvTablePageEvent {
  page: number;
  rows: number;
  first: number;
}
export interface AvTableCellContext<T> {
  $implicit: T;
  column: AvTableColumn<T>;
  value: T[keyof T];
  index: number;
}
@Directive({ selector: 'ng-template[avTableCell]', standalone: true })
export class AvTableCell<T> {
  readonly avTableCell = input.required<readonly T[]>();
  readonly template = inject<TemplateRef<AvTableCellContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: AvTableCell<T>,
    context: unknown,
  ): context is AvTableCellContext<T> {
    return true;
  }
}
@Component({
  selector: 'av-table',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './table.html',
  styleUrl: './table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvTable<T> {
  readonly value = input<readonly T[]>([]);
  readonly columns = input.required<readonly AvTableColumn<T>[]>();
  readonly label = input('Data table');
  readonly paginator = input(false, { transform: booleanAttribute });
  readonly rows = input(10);
  readonly loading = input(false, { transform: booleanAttribute });
  readonly striped = input(false, { transform: booleanAttribute });
  readonly gridlines = input(false, { transform: booleanAttribute });
  readonly avSize = input<'sm' | 'md' | 'lg'>('md');
  readonly emptyMessage = input('No records found.');
  readonly trackBy = input<(index: number, row: T) => unknown>((_index, row) => row);
  readonly onSort = output<AvTableSortEvent<T>>();
  readonly onPage = output<AvTablePageEvent>();
  protected readonly cell = contentChild<AvTableCell<T>>(AvTableCell);
  private readonly requestedSort = signal<AvTableSortEvent<T> | null>(null);
  protected readonly sorting = computed(() => {
    const sort = this.requestedSort();
    return sort && this.columns().some((column) => column.field === sort.field && column.sortable)
      ? sort
      : null;
  });
  protected readonly sorted = computed(() => {
    const sort = this.sorting();
    if (!sort) return this.value();
    return [...this.value()].sort(
      (a, b) => this.compare(a[sort.field], b[sort.field]) * sort.order,
    );
  });
  protected readonly pageSize = computed(() =>
    Number.isFinite(this.rows()) ? Math.max(1, Math.floor(this.rows())) : 10,
  );
  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.value().length / this.pageSize())),
  );
  protected readonly page = linkedSignal({
    source: () => [this.value(), this.pageSize(), this.paginator(), this.sorting()],
    computation: () => 0,
  });
  protected readonly first = computed(() => (this.paginator() ? this.page() * this.pageSize() : 0));
  protected readonly visible = computed(() =>
    this.paginator()
      ? this.sorted().slice(this.first(), this.first() + this.pageSize())
      : this.sorted(),
  );
  protected readonly colspan = computed(() => Math.max(1, this.columns().length));
  private compare(a: unknown, b: unknown): number {
    if (a == null && b == null) return 0;
    if (a == null) return -1;
    if (b == null) return 1;
    if (typeof a === 'number' && typeof b === 'number')
      return (Number.isNaN(a) ? 0 : a) - (Number.isNaN(b) ? 0 : b);
    if (a instanceof Date && b instanceof Date) return a.getTime() - b.getTime();
    return String(a).localeCompare(String(b), 'en', { numeric: true, sensitivity: 'base' });
  }
  protected sort(column: AvTableColumn<T>): void {
    if (this.loading() || !column.sortable) return;
    const previous = this.sorting();
    const next: AvTableSortEvent<T> = {
      field: column.field,
      order: previous?.field === column.field && previous.order === 1 ? -1 : 1,
    };
    this.requestedSort.set(next);
    this.onSort.emit({ ...next });
  }
  protected go(page: number): void {
    if (this.loading() || page < 0 || page >= this.pageCount() || page === this.page()) return;
    this.page.set(page);
    this.onPage.emit({ page, rows: this.pageSize(), first: this.first() });
  }
}
