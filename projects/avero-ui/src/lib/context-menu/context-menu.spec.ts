import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AvContextMenu, AvContextMenuItem } from './context-menu';

describe('AvContextMenu', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));
  afterEach(() => TestBed.resetTestingModule());
  async function setup(model: AvContextMenuItem[]) {
    const fixture = TestBed.createComponent(AvContextMenu);
    const target = document.createElement('button');
    document.body.append(target);
    fixture.componentRef.setInput('target', target);
    fixture.componentRef.setInput('model', model);
    await fixture.whenStable();
    const show = async () => {
      target.dispatchEvent(
        new MouseEvent('contextmenu', {
          bubbles: true,
          cancelable: true,
          clientX: 30,
          clientY: 40,
        }),
      );
      await fixture.whenStable();
    };
    const key = async (value: string) => {
      document.activeElement?.dispatchEvent(
        new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }),
      );
      await fixture.whenStable();
    };
    return {
      fixture,
      target,
      show,
      key,
      destroy: () => {
        fixture.destroy();
        target.remove();
      },
    };
  }
  it('opens from the target and skips hidden, separator and disabled items with keyboard navigation', async () => {
    const s = await setup([
      { label: 'Hidden', visible: false },
      { label: 'Disabled', disabled: true },
      { separator: true },
      { label: 'Open' },
      { label: 'Save' },
    ]);
    await s.show();
    expect(s.fixture.componentInstance.visible()).toBe(true);
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Open');
    await s.key('ArrowDown');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Save');
    await s.key('Home');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Open');
    await s.key('Escape');
    expect(s.fixture.componentInstance.visible()).toBe(false);
    expect(document.activeElement).toBe(s.target);
    s.destroy();
  });
  it('opens nested menus and returns focus to their parent', async () => {
    const command = vi.fn();
    const s = await setup([{ label: 'Share', items: [{ label: 'Copy', command }] }]);
    await s.show();
    await s.key('ArrowRight');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Copy');
    await s.key('ArrowLeft');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Share');
    await s.key('Enter');
    await s.key('Enter');
    expect(command).toHaveBeenCalledTimes(1);
    expect(s.fixture.componentInstance.visible()).toBe(false);
    s.destroy();
  });
  it('supports Shift+F10 and prefix search; Tab dismisses without preventing its default action', async () => {
    const s = await setup([{ label: 'Open' }, { label: 'Print' }, { label: 'Preview' }]);
    s.target.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'F10', shiftKey: true, bubbles: true, cancelable: true }),
    );
    await s.fixture.whenStable();
    await s.key('p');
    await s.key('r');
    await s.key('e');
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Preview');
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
    document.activeElement?.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
    expect(s.fixture.componentInstance.visible()).toBe(false);
    s.destroy();
  });
  it('blocks disabled actions and dismisses on outside click', async () => {
    const command = vi.fn();
    const s = await setup([{ label: 'Disabled', disabled: true, command }]);
    await s.show();
    s.fixture.nativeElement.querySelector('button').click();
    expect(command).not.toHaveBeenCalled();
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(s.fixture.componentInstance.visible()).toBe(false);
    s.destroy();
  });
  it('keeps a manually opened menu visible without a target and reacts to disabled changes', async () => {
    const command = vi.fn();
    const fixture = TestBed.createComponent(AvContextMenu);
    fixture.componentRef.setInput('model', [{ label: 'Preview', command }]);
    await fixture.whenStable();
    fixture.componentInstance.show(new MouseEvent('click', { clientX: 50, clientY: 50 }));
    await fixture.whenStable();
    expect(fixture.componentInstance.visible()).toBe(true);
    fixture.nativeElement.querySelector('button').click();
    expect(command).toHaveBeenCalledTimes(1);
    fixture.componentInstance.show(new MouseEvent('click'));
    await fixture.whenStable();
    fixture.componentRef.setInput('disabled', true);
    await fixture.whenStable();
    expect(fixture.componentInstance.visible()).toBe(false);
  });
  it('removes target and document listeners on destruction', async () => {
    const s = await setup([{ label: 'Open' }]);
    await s.show();
    const remove = vi.spyOn(document, 'removeEventListener');
    const targetRemove = vi.spyOn(s.target, 'removeEventListener');
    s.destroy();
    expect(remove).toHaveBeenCalledWith('pointerdown', expect.any(Function), true);
    expect(targetRemove).toHaveBeenCalledWith('contextmenu', expect.any(Function));
    vi.restoreAllMocks();
  });
});
