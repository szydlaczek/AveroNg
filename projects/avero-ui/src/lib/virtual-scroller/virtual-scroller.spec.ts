import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  AvVirtualScroller,
  AvVirtualScrollerItem,
  AvVirtualScrollerLoader,
} from './virtual-scroller';

@Component({
  imports: [AvVirtualScroller, AvVirtualScrollerItem, AvVirtualScrollerLoader],
  template: `<av-virtual-scroller
    [items]="items()"
    [itemSize]="40"
    [buffer]="0"
    [loading]="loading()"
  >
    <ng-template [avVirtualScrollerItem]="items()" let-item let-index="index" let-first="first">
      <button (click)="selected = item?.name ?? ''">
        {{ item?.name }}:{{ index }}:{{ first }}
      </button>
    </ng-template>
    <ng-template avVirtualScrollerLoader let-index="index"
      ><span class="loader">Loading {{ index }}</span></ng-template
    >
  </av-virtual-scroller>`,
})
class Host {
  items = signal(Array.from({ length: 100 }, (_, i) => ({ name: `Item ${i}` })));
  loading = signal(false);
  selected = '';
}

describe('AvVirtualScroller', () => {
  let height: number;
  let width: number;
  let resize: () => void;
  let disconnect: ReturnType<typeof vi.fn>;
  beforeEach(() => {
    height = 200;
    width = 300;
    vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(() => height);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width);
    disconnect = vi.fn();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(callback: () => void) {
          resize = callback;
        }
        observe() {}
        disconnect = disconnect;
      },
    );
  });
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  async function setup() {
    const fixture = TestBed.createComponent(AvVirtualScroller<string>);
    fixture.componentRef.setInput(
      'items',
      Array.from({ length: 10000 }, (_, i) => `Item ${i}`),
    );
    fixture.componentRef.setInput('itemSize', 40);
    fixture.componentRef.setInput('buffer', 2);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const viewport = root.querySelector<HTMLElement>('.viewport')!;
    return { fixture, root, viewport };
  }
  it('keeps the DOM bounded and computes buffered ranges for partial rows', async () => {
    const { fixture, root, viewport } = await setup();
    expect(root.querySelectorAll('.item')).toHaveLength(7);
    expect(root.querySelector<HTMLElement>('.spacer')!.style.height).toBe('400000px');
    viewport.scrollTop = 401;
    viewport.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
    expect(root.querySelectorAll('.item')).toHaveLength(10);
    expect(root.querySelector('.item')!.textContent).toContain('Item 8');
    expect(root.querySelector('.item')!.getAttribute('aria-posinset')).toBe('9');
    expect(root.querySelector('.item')!.getAttribute('aria-setsize')).toBe('10000');
    expect(root.querySelector<HTMLElement>('.content')!.style.transform).toBe('translateY(320px)');
    viewport.scrollTop = 0;
    viewport.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
    expect(root.querySelector('.item')!.textContent).toContain('Item 0');
  });
  it('clamps programmatic jumps and recovers when data shrinks or becomes empty', async () => {
    const { fixture, root, viewport } = await setup();
    fixture.componentInstance.scrollToIndex(20000);
    await fixture.whenStable();
    expect(viewport.scrollTop).toBe(399800);
    expect(root.querySelector('.item:last-child')!.textContent).toContain('Item 9999');
    fixture.componentRef.setInput('items', ['Only item']);
    await fixture.whenStable();
    expect(viewport.scrollTop).toBe(0);
    expect(root.querySelectorAll('.item')).toHaveLength(1);
    fixture.componentRef.setInput('items', []);
    await fixture.whenStable();
    expect(root.querySelectorAll('.item')).toHaveLength(0);
    expect(root.querySelector('[role="status"]')!.textContent).toContain('No items found');
  });
  it('virtualizes horizontally and resets the offset when orientation changes', async () => {
    const { fixture, root, viewport } = await setup();
    fixture.componentRef.setInput('orientation', 'horizontal');
    fixture.componentRef.setInput('itemSize', 100);
    await fixture.whenStable();
    fixture.componentInstance.scrollToIndex(50);
    await fixture.whenStable();
    expect(viewport.scrollLeft).toBe(5000);
    expect(root.querySelectorAll('.item')).toHaveLength(7);
    expect(root.querySelector<HTMLElement>('.content')!.style.transform).toBe('translateX(4800px)');
    expect(root.querySelector<HTMLElement>('.spacer')!.style.width).toBe('1000000px');
    fixture.componentRef.setInput('orientation', 'vertical');
    await fixture.whenStable();
    expect(viewport.scrollLeft).toBe(0);
    expect(root.querySelector('.item')!.textContent).toContain('Item 0');
  });
  it('responds to container resizing, including becoming visible, and disconnects', async () => {
    height = 0;
    const { fixture, root } = await setup();
    expect(root.querySelectorAll('.item')).toHaveLength(0);
    height = 400;
    resize();
    await fixture.whenStable();
    expect(root.querySelectorAll('.item')).toHaveLength(12);
    height = 80;
    resize();
    await fixture.whenStable();
    expect(root.querySelectorAll('.item')).toHaveLength(4);
    fixture.destroy();
    expect(disconnect).toHaveBeenCalledOnce();
  });
  it('requests lazy ranges once, renders missing rows and accepts indexed data', async () => {
    const fixture = TestBed.createComponent(AvVirtualScroller<string>);
    fixture.componentRef.setInput('lazy', true);
    fixture.componentRef.setInput('totalRecords', 10000);
    fixture.componentRef.setInput('itemSize', 40);
    fixture.componentRef.setInput('buffer', 0);
    const load = vi.fn();
    fixture.componentInstance.onLazyLoad.subscribe(load);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(load).toHaveBeenCalledExactlyOnceWith({ first: 0, last: 5 });
    expect(root.querySelectorAll('.skeleton')).toHaveLength(5);
    fixture.componentRef.setInput('items', ['A', 'B', 'C', 'D', 'E']);
    await fixture.whenStable();
    expect(root.querySelectorAll('.skeleton')).toHaveLength(0);
    expect(load).toHaveBeenCalledTimes(1);
    fixture.componentInstance.scrollToIndex(100);
    await fixture.whenStable();
    expect(load).toHaveBeenLastCalledWith({ first: 100, last: 105 });
    const viewport = root.querySelector<HTMLElement>('.viewport')!;
    viewport.dispatchEvent(new Event('scroll'));
    await fixture.whenStable();
    expect(load).toHaveBeenCalledTimes(2);
    const items = new Array<string | undefined>(105);
    items[100] = 'Loaded 100';
    fixture.componentRef.setInput('items', items);
    await fixture.whenStable();
    expect(root.querySelector('.item')!.textContent).toContain('Loaded 100');
    expect(root.querySelectorAll('.skeleton')).toHaveLength(4);
    expect(load).toHaveBeenCalledTimes(2);
  });
  it('renders typed item and loader templates and preserves DOM identity', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const button = root.querySelector<HTMLButtonElement>('button')!;
    expect(button.textContent).toContain('Item 0:0:true');
    button.click();
    expect(fixture.componentInstance.selected).toBe('Item 0');
    fixture.componentInstance.items.update((items) => items.map((item) => ({ ...item })));
    await fixture.whenStable();
    expect(root.querySelector('button')).toBe(button);
    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();
    expect(root.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(root.querySelectorAll('.loader')).toHaveLength(5);
    expect(root.querySelector('.loader')!.textContent).toBe('Loading 0');
  });
  it('handles invalid sizes and negative buffer without unbounded rendering', async () => {
    const { fixture, root } = await setup();
    fixture.componentRef.setInput('itemSize', 0);
    fixture.componentRef.setInput('buffer', -10);
    await fixture.whenStable();
    expect(root.querySelectorAll('.item')).toHaveLength(5);
    fixture.componentInstance.scrollToIndex(-100);
    await fixture.whenStable();
    expect(root.querySelector('.item')!.getAttribute('aria-posinset')).toBe('1');
  });
});
