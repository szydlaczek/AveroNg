import { TestBed } from '@angular/core/testing';
import { AvBlockUI } from './block-ui';

describe('AvBlockUI', () => {
  const originals = new Map<string, PropertyDescriptor | undefined>();
  beforeEach(() => {
    for (const method of ['show', 'showModal', 'close']) {
      originals.set(method, Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, method));
      Object.defineProperty(HTMLDialogElement.prototype, method, { configurable: true, value: function(this: HTMLDialogElement) {
        if (method === 'close') this.removeAttribute('open');
        else this.setAttribute('open', '');
      } });
    }
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    for (const [method, descriptor] of originals) {
      if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, method, descriptor);
      else Reflect.deleteProperty(HTMLDialogElement.prototype, method);
    }
  });
  it('blocks a target and restores its original accessibility state', async () => {
    const target = document.createElement('section');
    target.setAttribute('aria-busy', 'false');
    target.inert = false;
    const fixture = TestBed.createComponent(AvBlockUI);
    fixture.componentRef.setInput('target', target);
    fixture.componentRef.setInput('blocked', true);
    await fixture.whenStable();
    expect(target.inert).toBe(true);
    expect(target.getAttribute('aria-busy')).toBe('true');
    expect(fixture.nativeElement.querySelector('dialog').open).toBe(true);
    fixture.componentRef.setInput('blocked', false);
    await fixture.whenStable();
    expect(target.inert).toBe(false);
    expect(target.getAttribute('aria-busy')).toBe('false');
    expect(fixture.nativeElement.querySelector('dialog').open).toBe(false);
  });
  it('keeps a shared target locked until the last blocker is destroyed', async () => {
    const target = document.createElement('section');
    target.inert = true;
    const fixtures = [TestBed.createComponent(AvBlockUI), TestBed.createComponent(AvBlockUI)];
    for (const fixture of fixtures) {
      fixture.componentRef.setInput('target', target);
      fixture.componentRef.setInput('blocked', true);
      await fixture.whenStable();
    }
    fixtures[0].destroy();
    expect(target.getAttribute('aria-busy')).toBe('true');
    fixtures[1].destroy();
    expect(target.hasAttribute('aria-busy')).toBe(false);
    expect(target.inert).toBe(true);
  });
  it('uses document mode, prevents Escape dismissal and cleans up on destroy', async () => {
    const fixture = TestBed.createComponent(AvBlockUI);
    fixture.componentRef.setInput('blocked', true);
    await fixture.whenStable();
    const dialog: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(document.body.getAttribute('aria-busy')).toBe('true');
    const cancel = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    expect(dialog.open).toBe(true);
    fixture.destroy();
    expect(document.body.hasAttribute('aria-busy')).toBe(false);
  });
  it('releases the old target when switching targets while blocked', async () => {
    const first = document.createElement('section');
    const second = document.createElement('section');
    first.inert = false;
    const fixture = TestBed.createComponent(AvBlockUI);
    fixture.componentRef.setInput('target', first);
    fixture.componentRef.setInput('blocked', true);
    await fixture.whenStable();
    fixture.componentRef.setInput('target', second);
    await fixture.whenStable();
    expect(first.inert).toBe(false);
    expect(first.hasAttribute('aria-busy')).toBe(false);
    expect(second.inert).toBe(true);
  });
});
