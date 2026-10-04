import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvImage } from './image';

@Component({
  imports: [AvImage],
  template: `<av-image src="thumb.jpg" preview
    ><ng-template #image><span>Custom thumbnail</span></ng-template
    ><ng-template #indicator>View</ng-template
    ><ng-template #preview><p>Custom preview</p></ng-template></av-image
  >`,
})
class Host {}

describe('AvImage', () => {
  const originals = ['showModal', 'close'].map(
    (name) => [name, Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name)] as const,
  );
  beforeEach(() => {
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
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    originals.forEach(([name, descriptor]) =>
      descriptor
        ? Object.defineProperty(HTMLDialogElement.prototype, name, descriptor)
        : Reflect.deleteProperty(HTMLDialogElement.prototype, name),
    );
  });
  async function setup(preview = true) {
    const fixture = TestBed.createComponent(AvImage);
    fixture.componentRef.setInput('src', 'small.jpg');
    fixture.componentRef.setInput('alt', 'Coastline');
    fixture.componentRef.setInput('width', 320);
    fixture.componentRef.setInput('preview', preview);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const click = async (label: string) => {
      root.querySelector<HTMLButtonElement>(`[aria-label="${label}"]`)!.click();
      await fixture.whenStable();
    };
    return { fixture, root, click };
  }
  it('renders native image attributes without an interactive trigger by default', async () => {
    const { fixture, root } = await setup(false);
    expect(root.querySelector('img')?.getAttribute('alt')).toBe('Coastline');
    expect(root.querySelector('img')?.getAttribute('width')).toBe('320');
    expect(root.querySelector('.trigger')).toBeNull();
    fixture.componentInstance.open();
    await fixture.whenStable();
    expect(root.querySelector('dialog')?.open).toBe(false);
  });
  it('opens the high-resolution source, emits visibility and restores trigger focus on cancel', async () => {
    const { fixture, root, click } = await setup();
    fixture.componentRef.setInput('previewSrc', 'large.jpg');
    const shown = vi.fn(),
      hidden = vi.fn();
    fixture.componentInstance.onShow.subscribe(shown);
    fixture.componentInstance.onHide.subscribe(hidden);
    root.querySelector<HTMLButtonElement>('.trigger')!.focus();
    await click('Preview image: Coastline');
    expect(root.querySelector('.preview-image')?.getAttribute('src')).toBe('large.jpg');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Close preview');
    expect(shown).toHaveBeenCalledTimes(1);
    root.querySelector('dialog')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    await fixture.whenStable();
    expect(root.querySelector('dialog')!.open).toBe(false);
    expect(document.activeElement).toBe(root.querySelector('.trigger'));
    expect(hidden).toHaveBeenCalledTimes(1);
  });
  it('bounds zoom, rotates, resets and starts fresh after reopening', async () => {
    const { root, click } = await setup();
    await click('Preview image: Coastline');
    for (let i = 0; i < 10; i++) await click('Zoom in');
    expect(root.querySelector('.zoom')?.textContent).toContain('300%');
    expect(root.querySelector<HTMLButtonElement>('[aria-label="Zoom in"]')!.disabled).toBe(true);
    await click('Rotate right');
    expect((root.querySelector('.transformed') as HTMLElement).style.transform).toContain(
      'rotate(90deg)',
    );
    await click('Reset image');
    expect(root.querySelector('.zoom')?.textContent).toContain('100%');
    for (let i = 0; i < 4; i++) await click('Zoom out');
    expect(root.querySelector('.zoom')?.textContent).toContain('50%');
    await click('Close preview');
    await click('Preview image: Coastline');
    expect(root.querySelector('.zoom')?.textContent).toContain('100%');
  });
  it('supports custom thumbnail, indicator and transformed preview content', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('.trigger')?.textContent).toContain('Custom thumbnail');
    expect(root.querySelector('.indicator')?.textContent).toBe('View');
    root.querySelector<HTMLButtonElement>('.trigger')!.click();
    await fixture.whenStable();
    expect(root.querySelector('.transformed')?.textContent).toContain('Custom preview');
    root.querySelector<HTMLButtonElement>('[aria-label="Close preview"]')!.click();
    await fixture.whenStable();
  });
  it('reports preview image errors and can retry on the next opening', async () => {
    const { fixture, root, click } = await setup();
    const errors = vi.fn();
    fixture.componentInstance.onImageError.subscribe(errors);
    await click('Preview image: Coastline');
    root.querySelector('.preview-image')!.dispatchEvent(new Event('error'));
    await fixture.whenStable();
    expect(root.textContent).toContain('The image could not be loaded');
    expect(errors).toHaveBeenCalledTimes(1);
    await click('Close preview');
    await click('Preview image: Coastline');
    expect(root.querySelector('.preview-image')).not.toBeNull();
    await click('Close preview');
  });
});
