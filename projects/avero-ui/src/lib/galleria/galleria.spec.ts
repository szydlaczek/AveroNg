import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvGalleria } from './galleria';

@Component({
  imports: [AvGalleria],
  template: `<av-galleria [value]="items" showItemNavigators showIndicators [numVisible]="2">
    <ng-template #item let-item
      ><h2>{{ item }}</h2></ng-template
    >
    <ng-template #thumbnail let-item>{{ item }}</ng-template>
    <ng-template #caption let-item>Caption {{ item }}</ng-template>
  </av-galleria>`,
})
class Host {
  items = ['One', 'Two', 'Three', 'Four'];
}

describe('AvGalleria', () => {
  const dialogMethods = ['showModal', 'close'].map(name =>
    [name, Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name)] as const);
  beforeEach(() => {
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    for (const [name, descriptor] of dialogMethods) {
      if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, name, descriptor);
      else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
    }
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  async function setup() {
    const fixture = TestBed.createComponent(AvGalleria);
    fixture.componentRef.setInput('value', ['One', 'Two', 'Three', 'Four']);
    fixture.componentRef.setInput('showItemNavigators', true);
    fixture.componentRef.setInput('numVisible', 2);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const click = async (label: string) => {
      root.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!.click();
      await fixture.whenStable();
    };
    return { fixture, root, click };
  }
  it('renders item, thumbnail and caption templates and updates selection', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('h2')?.textContent).toBe('One');
    root.querySelector<HTMLButtonElement>('[aria-label="Show image 2"]')!.click();
    await fixture.whenStable();
    expect(root.querySelector('h2')?.textContent).toBe('Two');
    expect(root.querySelector('.caption')?.textContent).toBe('Caption Two');
    expect(root.querySelector('.indicator[aria-current]')?.getAttribute('aria-label')).toBe(
      'Image 2',
    );
  });
  it('bounds and loops selection and clamps controlled indices when data shrinks', async () => {
    const { fixture, root, click } = await setup();
    expect(root.querySelector<HTMLButtonElement>('[aria-label="Previous image"]')!.disabled).toBe(
      true,
    );
    fixture.componentRef.setInput('circular', true);
    await fixture.whenStable();
    await click('Previous image');
    expect(fixture.componentInstance.activeIndex()).toBe(3);
    await click('Next image');
    expect(fixture.componentInstance.activeIndex()).toBe(0);
    fixture.componentRef.setInput('activeIndex', 100);
    fixture.componentRef.setInput('value', ['Only']);
    await fixture.whenStable();
    expect(root.querySelector('.fallback')?.textContent).toContain('Only');
    fixture.componentRef.setInput('value', []);
    await fixture.whenStable();
    expect(root.textContent).toContain('No images to display');
  });
  it('moves thumbnail focus across the visible window using the keyboard', async () => {
    const { fixture, root } = await setup();
    const first = root.querySelector<HTMLElement>('.thumbnail')!;
    first.focus();
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.activeIndex()).toBe(3);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Show image 4');
    expect(root.querySelector<HTMLElement>('[aria-label="Show image 4"]')!.hidden).toBe(false);
  });
  it('uses the smallest responsive breakpoint', async () => {
    const { fixture, root } = await setup();
    fixture.componentRef.setInput('responsiveOptions', [
      { breakpoint: '1000px', numVisible: 3 },
      { breakpoint: '600px', numVisible: 1 },
    ]);
    vi.stubGlobal('innerWidth', 500);
    window.dispatchEvent(new Event('resize'));
    await fixture.whenStable();
    expect(root.querySelectorAll('.thumbnail:not([hidden])')).toHaveLength(1);
  });
  it('pauses autoplay and disposes its timer', async () => {
    const { fixture, root } = await setup();
    vi.useFakeTimers();
    fixture.componentRef.setInput('autoPlay', true);
    fixture.componentRef.setInput('transitionInterval', 1000);
    fixture.detectChanges();
    TestBed.tick();
    vi.advanceTimersByTime(1000);
    expect(fixture.componentInstance.activeIndex()).toBe(1);
    root.querySelector<HTMLButtonElement>('.playback')!.click();
    fixture.detectChanges();
    TestBed.tick();
    vi.advanceTimersByTime(2000);
    expect(fixture.componentInstance.activeIndex()).toBe(1);
    fixture.destroy();
    vi.advanceTimersByTime(2000);
    expect(fixture.componentInstance.activeIndex()).toBe(1);
  });
  it('opens a modal viewer and closes it with Escape', async () => {
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.open = true;
      },
    });
    Object.defineProperty(HTMLDialogElement.prototype, 'close', {
      configurable: true,
      value: function (this: HTMLDialogElement) {
        this.open = false;
      },
    });
    const { fixture, root } = await setup();
    fixture.componentRef.setInput('fullScreen', true);
    fixture.componentRef.setInput('visible', true);
    await fixture.whenStable();
    const dialog = root.querySelector('dialog')!;
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.visible()).toBe(false);
    expect(dialog.open).toBe(false);
  });
});

