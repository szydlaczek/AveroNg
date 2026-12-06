import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvTable, AvTableCell, AvTableColumn, AvTablePageEvent, AvTableSortEvent } from './table';
interface Item {
  name: string;
  amount: number | null;
}
@Component({
  imports: [AvTable, AvTableCell],
  template: `<av-table
    label="Inventory"
    [value]="items()"
    [columns]="columns"
    [paginator]="paginate()"
    [rows]="rows()"
    [loading]="loading()"
    [lazy]="lazy()"
    [totalRecords]="total()"
    [pageIndex]="index()"
    (onPageChange)="changes.push($event)"
    (onSort)="sorts.push($event)"
    (onPage)="pages.push($event)"
  >
    @if (custom()) {
      <ng-template
        [avTableCell]="items()"
        let-item
        let-column="column"
        let-value="value"
        let-index="index"
        ><button (click)="selected = item.name">
          {{ index }}:{{ column.field }}:{{ value }}
        </button></ng-template
      >
    }
  </av-table>`,
})
class Host {
  readonly items = signal<Item[]>([
    { name: 'Beta', amount: 20 },
    { name: 'Alpha', amount: 3 },
    { name: 'Gamma', amount: 100 },
    { name: 'Delta', amount: null },
  ]);
  readonly columns: AvTableColumn<Item>[] = [
    { field: 'name', header: 'Name', sortable: true },
    { field: 'amount', header: 'Amount', sortable: true },
  ];
  readonly rows = signal(2);
  readonly lazy = signal(false);
  readonly total = signal(0);
  readonly index = signal(0);
  readonly changes: AvTablePageEvent[] = [];
  readonly paginate = signal(true);
  readonly loading = signal(false);
  readonly custom = signal(false);
  readonly sorts: AvTableSortEvent<Item>[] = [];
  readonly pages: AvTablePageEvent[] = [];
  selected = '';
}
describe('AvTable', () => {
  it('requests API pages, preserves the page after responses and does not slice or sort server data', async () => {
    const { fixture, host, root, click, names } = await setup();
    host.lazy.set(true);
    host.total.set(7);
    host.items.set([
      { name: 'Beta', amount: 20 },
      { name: 'Alpha', amount: 3 },
    ]);
    await fixture.whenStable();
    await click('[aria-label="Next page"]');
    expect(host.changes).toEqual([{ page: 1, rows: 2, first: 2 }]);
    expect(host.pages).toEqual(host.changes);
    host.loading.set(true);
    host.items.set([]);
    await fixture.whenStable();
    expect(root.querySelector('nav')?.textContent).toContain('Loading page 2');
    await click('[aria-label="Next page"]');
    expect(host.changes).toHaveLength(1);
    host.items.set([
      { name: 'Zeta', amount: 4 },
      { name: 'Delta', amount: 8 },
    ]);
    host.loading.set(false);
    await fixture.whenStable();
    expect(names()).toEqual(['Zeta', 'Delta']);
    expect(root.querySelector('nav')?.textContent).toContain('3–4 of 7');
    await click('th:first-child button');
    expect(names()).toEqual(['Zeta', 'Delta']);
    expect(root.querySelector('nav')?.textContent).toContain('Page 1 / 4');
    expect(host.changes).toHaveLength(1);
  });
  it('accepts external page changes and clamps the page when the server total shrinks', async () => {
    const { fixture, host, root } = await setup();
    host.lazy.set(true);
    host.total.set(9);
    host.index.set(3);
    await fixture.whenStable();
    expect(root.querySelector('nav')?.textContent).toContain('Page 4 / 5');
    host.total.set(3);
    await fixture.whenStable();
    expect(root.querySelector('nav')?.textContent).toContain('Page 2 / 2');
    host.index.set(0);
    await fixture.whenStable();
    expect(root.querySelector('nav')?.textContent).toContain('Page 1 / 2');
    expect(host.changes).toHaveLength(0);
  });
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const click = async (selector: string) => {
      root.querySelector<HTMLButtonElement>(selector)!.click();
      await fixture.whenStable();
    };
    const names = () =>
      [...root.querySelectorAll('tbody tr')].map((row) =>
        row.querySelector('td')!.textContent!.trim(),
      );
    return { fixture, root, host: fixture.componentInstance, click, names };
  }
  it('renders native table semantics and paginates with zero-based events', async () => {
    const { root, host, click, names } = await setup();
    expect(root.querySelector('caption')?.textContent?.trim()).toBe('Inventory');
    expect(root.querySelectorAll('th[scope="col"]')).toHaveLength(2);
    expect(names()).toEqual(['Beta', 'Alpha']);
    await click('[aria-label="Next page"]');
    expect(names()).toEqual(['Gamma', 'Delta']);
    expect(host.pages).toEqual([{ page: 1, rows: 2, first: 2 }]);
    expect(root.querySelector<HTMLButtonElement>('[aria-label="Next page"]')!.disabled).toBe(true);
    await click('[aria-label="First page"]');
    expect(names()).toEqual(['Beta', 'Alpha']);
  });
  it('sorts the entire collection numerically before pagination without mutating input', async () => {
    const { root, host, click, names } = await setup();
    const original = host.items().slice();
    await click('[aria-label="Next page"]');
    await click('th:nth-child(2) button');
    expect(names()).toEqual(['Delta', 'Alpha']);
    expect(root.querySelectorAll('th')[1].getAttribute('aria-sort')).toBe('ascending');
    await click('th:nth-child(2) button');
    expect(names()).toEqual(['Gamma', 'Beta']);
    expect(host.items()).toEqual(original);
    expect(host.sorts).toEqual([
      { field: 'amount', order: 1 },
      { field: 'amount', order: -1 },
    ]);
    expect(host.pages).toHaveLength(1);
    await click('th:first-child button');
    expect(names()).toEqual(['Alpha', 'Beta']);
    expect(root.querySelectorAll('th')[1].getAttribute('aria-sort')).toBe('none');
  });
  it('sorts natural numbers, case and accents without mutating the source collection', async () => {
    const { fixture, host, click, names } = await setup();
    const items = ['Item 10', 'item 2', 'Éclair', 'eclair', 'Item 1'].map((name) => ({
      name,
      amount: null,
    }));
    host.items.set(items);
    host.paginate.set(false);
    await fixture.whenStable();
    await click('th:first-child button');
    expect(names()).toEqual(['Éclair', 'eclair', 'Item 1', 'item 2', 'Item 10']);
    await click('th:first-child button');
    expect(names()).toEqual(['Item 10', 'item 2', 'Item 1', 'Éclair', 'eclair']);
    expect(host.items()).toEqual(items);
    expect(items.map((item) => item.name)).toEqual([
      'Item 10',
      'item 2',
      'Éclair',
      'eclair',
      'Item 1',
    ]);
  });
  it('resets pages on new data and page size, and supports unpaginated data', async () => {
    const { fixture, host, click, names, root } = await setup();
    await click('[aria-label="Last page"]');
    host.rows.set(1);
    await fixture.whenStable();
    expect(names()).toEqual(['Beta']);
    await click('[aria-label="Last page"]');
    host.items.set([{ name: 'Replacement', amount: 7 }]);
    await fixture.whenStable();
    expect(names()).toEqual(['Replacement']);
    expect(host.pages).toHaveLength(2);
    host.paginate.set(false);
    await fixture.whenStable();
    expect(root.querySelector('nav')).toBeNull();
  });
  it('provides typed cell context and preserves row actions after paging', async () => {
    const { fixture, host, root, click } = await setup();
    host.custom.set(true);
    await fixture.whenStable();
    await click('[aria-label="Next page"]');
    expect(root.querySelector('tbody button')?.textContent?.trim()).toBe('2:name:Gamma');
    await click('tbody button');
    expect(host.selected).toBe('Gamma');
  });
  it('blocks sort and navigation while loading and renders an empty state', async () => {
    const { fixture, host, root, click } = await setup();
    host.loading.set(true);
    await fixture.whenStable();
    expect(root.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(root.querySelector('tbody')?.textContent).toContain('Loading records');
    await click('th button');
    await click('[aria-label="Next page"]');
    expect(host.sorts).toHaveLength(0);
    expect(host.pages).toHaveLength(0);
    host.loading.set(false);
    host.items.set([]);
    await fixture.whenStable();
    expect(root.querySelector('td')?.getAttribute('colspan')).toBe('2');
    expect(root.querySelector('tbody')?.textContent).toContain('No records found');
    expect(root.querySelector('nav')).toBeNull();
  });
});
