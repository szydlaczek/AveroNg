import { TestBed } from '@angular/core/testing';
import { AvPaginator, AvPaginatorPageEvent } from './paginator';
describe('AvPaginator', () => {
  async function setup() {
    const fixture = TestBed.createComponent(AvPaginator);
    fixture.componentRef.setInput('totalRecords', 95);
    fixture.componentRef.setInput('rowsPerPageOptions', [10, 20, 50]);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const events: AvPaginatorPageEvent[] = [];
    fixture.componentInstance.onPageChange.subscribe((event) => events.push(event));
    const click = async (label: string) => {
      root.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!.click();
      await fixture.whenStable();
    };
    return { fixture, root, events, click };
  }
  it('navigates with bounded page links and emits the correct offset', async () => {
    const { fixture, root, events, click } = await setup();
    await click('Next page');
    expect(fixture.componentInstance.first()).toBe(10);
    expect(events).toEqual([{ page: 1, first: 10, rows: 10, pageCount: 10 }]);
    expect(root.querySelector('[aria-current="page"]')?.textContent?.trim()).toBe('2');
    await click('Last page');
    expect(root.querySelector('[role="status"]')?.textContent).toContain('91–95 of 95');
    expect(root.querySelectorAll('[aria-label^="Page "]')).toHaveLength(5);
    expect(root.querySelector<HTMLButtonElement>('[aria-label="Next page"]')!.disabled).toBe(true);
    await click('Page 10');
    expect(events).toHaveLength(2);
    await click('First page');
    expect(fixture.componentInstance.first()).toBe(0);
  });
  it('resets the offset and emits one event when the page size changes', async () => {
    const { fixture, root, events, click } = await setup();
    await click('Last page');
    const select = root.querySelector('select')!;
    select.value = '20';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(fixture.componentInstance.rows()).toBe(20);
    expect(fixture.componentInstance.first()).toBe(0);
    expect(events[1]).toEqual({ page: 0, first: 0, rows: 20, pageCount: 5 });
    expect(events).toHaveLength(2);
  });
  it('clamps external values without emitting and handles zero or invalid totals', async () => {
    const { fixture, root, events } = await setup();
    fixture.componentRef.setInput('first', 900);
    await fixture.whenStable();
    expect(root.querySelector('[role="status"]')?.textContent).toContain('91–95 of 95');
    expect(events).toHaveLength(0);
    fixture.componentRef.setInput('totalRecords', 0);
    await fixture.whenStable();
    expect(root.querySelector('[role="status"]')?.textContent).toContain('0–0 of 0');
    expect(root.querySelectorAll('[aria-label^="Page "]')).toHaveLength(0);
    fixture.componentRef.setInput('rows', NaN);
    fixture.componentRef.setInput('totalRecords', NaN);
    await fixture.whenStable();
    expect(root.textContent).not.toContain('NaN');
  });
  it('blocks interaction while loading or disabled and supports a compact report', async () => {
    const { fixture, root, events, click } = await setup();
    fixture.componentRef.setInput('loading', true);
    await fixture.whenStable();
    await click('Next page');
    expect(events).toHaveLength(0);
    expect(root.querySelector('select')!.disabled).toBe(true);
    fixture.componentRef.setInput('loading', false);
    fixture.componentRef.setInput('disabled', true);
    await fixture.whenStable();
    await click('Next page');
    expect(events).toHaveLength(0);
    fixture.componentRef.setInput('showPageLinks', false);
    fixture.componentRef.setInput('showFirstLastIcon', false);
    fixture.componentRef.setInput(
      'currentPageReportTemplate',
      'Page {currentPage} of {totalPages}',
    );
    await fixture.whenStable();
    expect(root.querySelectorAll('button')).toHaveLength(2);
    expect(root.querySelector('[role="status"]')?.textContent).toContain('Page 1 of 10');
  });
});
