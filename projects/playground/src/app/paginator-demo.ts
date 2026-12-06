import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvPaginator, AvPaginatorPageEvent } from 'avero-ui/paginator';
import { AvButton } from 'avero-ui/button';
@Component({
  selector: 'app-paginator-demo',
  imports: [RouterLink, AvPaginator, AvButton],
  templateUrl: './paginator-demo.html',
  styleUrls: ['./component-demo.scss', './paginator-demo.scss'],
})
export class PaginatorDemo {
  protected readonly records = Array.from({ length: 42 }, (_, i) => ({
    id: i + 1,
    name: `Project ${String(i + 1).padStart(2, '0')}`,
    status: i % 3 === 0 ? 'In progress' : 'Completed',
  }));
  protected readonly first = signal(0);
  protected readonly rows = signal(5);
  protected readonly compactFirst = signal(0);
  protected readonly loading = signal(false);
  protected readonly disabled = signal(false);
  protected readonly empty = signal(false);
  protected readonly total = computed(() => (this.empty() ? 0 : this.records.length));
  protected readonly visible = computed(() =>
    this.empty() ? [] : this.records.slice(this.first(), this.first() + this.rows()),
  );
  protected readonly event = signal('Change the page or the number of rows.');
  protected changed(event: AvPaginatorPageEvent): void {
    this.event.set(
      `page: ${event.page}, first: ${event.first}, rows: ${event.rows}, pageCount: ${event.pageCount}`,
    );
  }
  protected toggleEmpty(): void {
    this.empty.set(!this.empty());
    this.first.set(0);
  }
  protected readonly example = `<av-paginator [(first)]="first" [(rows)]="rows" [totalRecords]="totalRecords"
  [rowsPerPageOptions]="[5, 10, 20]" [loading]="isLoading()"
  (onPageChange)="loadPage($event)" />

loadPage(event: AvPaginatorPageEvent): void {
  // Use event.first as the API offset and event.rows as the limit.
  // Set isLoading before the request and clear it on success or error.
}`;
}
