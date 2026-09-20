import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvOrderList, AvOrderListItem, AvOrderListReorderEvent } from './order-list';
@Component({
  imports: [AvOrderList, AvOrderListItem],
  template: `<av-order-list
    inputId="tasks"
    [(value)]="items"
    [(selection)]="selection"
    [disabled]="disabled()"
    (onReorder)="events.push($event)"
    ><ng-template [avOrderListItem]="items()" let-item>{{ item.name }}</ng-template></av-order-list
  >`,
})
class Host {
  readonly items = signal<readonly { name: string }[]>([
    { name: 'Alpha' },
    { name: 'Beta' },
    { name: 'Gamma' },
  ]);
  readonly selection = signal<{ name: string } | null>(null);
  readonly disabled = signal(false);
  readonly events: AvOrderListReorderEvent<{ name: string }>[] = [];
}
describe('AvOrderList', () => {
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
  it('moves the selected item immutably and preserves selection', async () => {
    const { fixture, root, host, click } = await setup();
    const original = host.items();
    root.querySelectorAll<HTMLElement>('[role="option"]')[1].click();
    await fixture.whenStable();
    await click('Move up');
    expect(host.items().map((item) => item.name)).toEqual(['Beta', 'Alpha', 'Gamma']);
    expect(original.map((item) => item.name)).toEqual(['Alpha', 'Beta', 'Gamma']);
    expect(host.selection()).toBe(original[1]);
    expect(host.events[0]).toMatchObject({ from: 1, to: 0, item: original[1] });
    expect(root.querySelector('[aria-selected="true"]')?.textContent).toContain('Beta');
    expect(root.querySelector<HTMLButtonElement>('[aria-label="Move up"]')!.disabled).toBe(true);
    await click('Move to last');
    expect(host.items()[2]).toBe(original[1]);
    await click('Move to first');
    expect(host.items()[0]).toBe(original[1]);
  });
  it('selects and reorders using keyboard shortcuts', async () => {
    const { fixture, root, host } = await setup();
    const list = root.querySelector<HTMLElement>('[role="listbox"]')!;
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await fixture.whenStable();
    expect(host.selection()?.name).toBe('Alpha');
    list.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', altKey: true, bubbles: true }));
    await fixture.whenStable();
    expect(host.items()[2].name).toBe('Alpha');
    expect(list.getAttribute('aria-activedescendant')).toBe('tasks-option-2');
    expect(host.events).toHaveLength(1);
  });
  it('blocks disabled changes and handles stale selection and empty data', async () => {
    const { fixture, root, host } = await setup();
    host.disabled.set(true);
    await fixture.whenStable();
    root.querySelector<HTMLElement>('[role="option"]')!.click();
    expect(host.selection()).toBeNull();
    expect(Array.from(root.querySelectorAll('button')).every((button) => button.disabled)).toBe(
      true,
    );
    host.disabled.set(false);
    host.selection.set({ name: 'Missing' });
    await fixture.whenStable();
    expect(
      root.querySelector('[role="listbox"]')!.getAttribute('aria-activedescendant'),
    ).toBeNull();
    host.items.set([]);
    await fixture.whenStable();
    expect(root.querySelector('.empty')?.textContent).toContain('No items');
    expect(host.events).toEqual([]);
  });
  it('does not emit reorder events for programmatic changes or boundary actions', async () => {
    const { fixture, root, host, click } = await setup();
    host.selection.set(host.items()[0]);
    await fixture.whenStable();
    await click('Move up');
    host.items.set([...host.items()].reverse());
    await fixture.whenStable();
    expect(root.querySelector('[aria-selected="true"]')?.textContent).toContain('Alpha');
    expect(host.events).toEqual([]);
  });
});
