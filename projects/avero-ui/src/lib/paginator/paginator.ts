import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  model,
  output,
} from '@angular/core';
export interface AvPaginatorPageEvent {
  page: number;
  first: number;
  rows: number;
  pageCount: number;
}
@Component({
  selector: 'av-paginator',
  standalone: true,
  templateUrl: './paginator.html',
  styleUrl: './paginator.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvPaginator {
  readonly first = model(0);
  readonly rows = model(10);
  readonly totalRecords = input(0);
  readonly rowsPerPageOptions = input<readonly number[]>([]);
  readonly pageLinkSize = input(5);
  readonly label = input('Pagination');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  readonly showPageLinks = input(true, { transform: booleanAttribute });
  readonly showFirstLastIcon = input(true, { transform: booleanAttribute });
  readonly showCurrentPageReport = input(true, { transform: booleanAttribute });
  readonly currentPageReportTemplate = input('{first}–{last} of {totalRecords}');
  readonly onPageChange = output<AvPaginatorPageEvent>();
  protected readonly total = computed(() => this.integer(this.totalRecords(), 0));
  protected readonly size = computed(() => this.integer(this.rows(), 10, 1));
  protected readonly count = computed(() => Math.ceil(this.total() / this.size()));
  protected readonly page = computed(() =>
    Math.min(
      Math.floor(this.integer(this.first(), 0) / this.size()),
      Math.max(0, this.count() - 1),
    ),
  );
  protected readonly offset = computed(() => this.page() * this.size());
  protected readonly blocked = computed(() => this.disabled() || this.loading());
  protected readonly options = computed(() =>
    [
      ...new Set([
        this.size(),
        ...this.rowsPerPageOptions().filter((n) => Number.isSafeInteger(n) && n > 0),
      ]),
    ].sort((a, b) => a - b),
  );
  protected readonly pages = computed(() => {
    const length = Math.min(this.count(), this.integer(this.pageLinkSize(), 5, 1), 100);
    const start = Math.max(
      0,
      Math.min(this.page() - Math.floor(length / 2), this.count() - length),
    );
    return Array.from({ length }, (_, index) => start + index);
  });
  protected readonly report = computed(() => {
    const values: Record<string, number> = {
      first: this.total() ? this.offset() + 1 : 0,
      last: Math.min(this.offset() + this.size(), this.total()),
      totalRecords: this.total(),
      currentPage: this.count() ? this.page() + 1 : 0,
      totalPages: this.count(),
      rows: this.size(),
    };
    return this.currentPageReportTemplate().replace(
      /\{(first|last|totalRecords|currentPage|totalPages|rows)\}/g,
      (_match, key: string) => String(values[key]),
    );
  });
  private integer(value: number, fallback: number, min = 0): number {
    return Number.isFinite(value)
      ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(min, Math.floor(value)))
      : fallback;
  }
  protected go(page: number): void {
    if (this.blocked() || page < 0 || page >= this.count() || page === this.page()) return;
    const event = { page, first: page * this.size(), rows: this.size(), pageCount: this.count() };
    this.first.set(event.first);
    this.onPageChange.emit(event);
  }
  protected resize(event: Event): void {
    const rows = Number((event.target as HTMLSelectElement).value);
    if (this.blocked() || rows === this.size() || !this.options().includes(rows)) return;
    const change = { page: 0, first: 0, rows, pageCount: Math.ceil(this.total() / rows) };
    this.rows.set(rows);
    this.first.set(0);
    this.onPageChange.emit(change);
  }
}
