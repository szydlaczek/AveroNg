import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvDataView, AvDataViewItem, AvDataViewLayout, AvDataViewPageEvent } from './data-view';
@Component({
  imports: [AvDataView, AvDataViewItem],
  template: `<av-data-view
    [value]="items()"
    [rows]="rows()"
    [paginator]="paginate()"
    [loading]="loading()"
    [(layout)]="layout"
    (layoutChange)="layouts.push($event)"
    (onPage)="pages.push($event)"
  >
    <ng-template [avDataViewItem]="items()" let-item let-index="index" let-layout="layout"
      ><span class="entry">{{ index }}:{{ item.name }}:{{ layout }}</span
      ><button type="button" (click)="selected = item.name">
        Open {{ item.name }}
      </button></ng-template
    >
  </av-data-view>`,
})
class Host {
  readonly items = signal([
    { name: 'Alpha' },
    { name: 'Beta' },
    { name: 'Gamma' },
    { name: 'Delta' },
    { name: 'Epsilon' },
  ]);
  readonly rows = signal(2);
  readonly paginate = signal(true);
  readonly loading = signal(false);
  readonly layout = signal<AvDataViewLayout>('list');
  readonly layouts: AvDataViewLayout[] = [];
  readonly pages: AvDataViewPageEvent[] = [];
  selected = '';
}
describe('AvDataView', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const click = async (name: string) => {
      root.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!.click();
      await fixture.whenStable();
    };
    return { fixture, root, host: fixture.componentInstance, click };
  }
  it('paginates templates with absolute indexes and emits zero-based page events', async () => {
    const { root, host, click } = await setup();
    expect(root.querySelectorAll('.entry')).toHaveLength(2);
    expect(root.querySelector('.entry')?.textContent).toBe('0:Alpha:list');
    await click('Next page');
    expect(root.querySelector('.entry')?.textContent).toBe('2:Gamma:list');
    expect(host.pages).toEqual([{ page: 1, rows: 2, first: 2 }]);
    await click('Last page');
    expect(root.querySelectorAll('.entry')).toHaveLength(1);
    expect(root.querySelector('.entry')?.textContent).toBe('4:Epsilon:list');
    expect(root.querySelector<HTMLButtonElement>('[aria-label="Next page"]')!.disabled).toBe(true);
    await click('First page');
    expect(root.querySelector('.entry')?.textContent).toBe('0:Alpha:list');
  });
  it('switches layout without losing the page and preserves template actions', async () => {
    const { fixture, root, host, click } = await setup();
    await click('Next page');
    root.querySelectorAll<HTMLButtonElement>('.layouts button')[1].click();
    await fixture.whenStable();
    expect(host.layout()).toBe('grid');
    expect(host.layouts).toEqual(['grid']);
    expect(root.querySelector('.entry')?.textContent).toBe('2:Gamma:grid');
    root.querySelector<HTMLButtonElement>('li button')!.click();
    expect(host.selected).toBe('Gamma');
    expect(root.querySelectorAll('.entry')).toHaveLength(2);
  });
  it('resets to the first page when data or page size changes without emitting', async () => {
    const { fixture, root, host, click } = await setup();
    await click('Last page');
    host.items.set([{ name: 'Replacement' }]);
    await fixture.whenStable();
    expect(root.querySelector('.entry')?.textContent).toBe('0:Replacement:list');
    expect(host.pages).toHaveLength(1);
    host.rows.set(0);
    await fixture.whenStable();
    expect(root.querySelectorAll('.entry')).toHaveLength(1);
    expect(host.pages).toHaveLength(1);
  });
  it('shows loading and empty states and blocks navigation while loading', async () => {
    const { fixture, root, host } = await setup();
    host.loading.set(true);
    await fixture.whenStable();
    expect(root.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(root.querySelector('.message')?.textContent).toContain('Loading');
    expect(root.querySelector('li')).toBeNull();
    expect(root.querySelector<HTMLButtonElement>('[aria-label="Next page"]')!.disabled).toBe(true);
    host.loading.set(false);
    host.items.set([]);
    await fixture.whenStable();
    expect(root.querySelector('.message')?.textContent).toContain('No items found');
    expect(root.querySelector('.pagination')).toBeNull();
  });
  it('renders the whole collection when pagination is off', async () => {
    const { fixture, root, host } = await setup();
    host.paginate.set(false);
    await fixture.whenStable();
    expect(root.querySelectorAll('.entry')).toHaveLength(5);
    expect(root.querySelector('.pagination')).toBeNull();
  });
});
