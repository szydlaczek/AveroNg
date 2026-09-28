import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvPopover } from './popover';

@Component({
  imports: [AvPopover],
  template: `<button
      id="first"
      aria-controls="existing"
      aria-expanded="false"
      (click)="panel.toggle($event)"
    >
      Open
    </button>
    <button id="second" (click)="panel.show($event)">Other target</button>
    <button id="outside">Outside</button>
    <av-popover
      #panel
      inputId="test-popover"
      ariaLabel="Quick details"
      [dismissable]="dismissable()"
      [closeOnEscape]="escape()"
      [focusOnShow]="focus()"
      [showCloseIcon]="true"
      (onShow)="shows = shows + 1"
      (onHide)="hides = hides + 1"
    >
      <input aria-label="Note" data-default-focus />
      <button class="done" (click)="panel.hide()">Done</button>
    </av-popover>`,
})
class Host {
  readonly popover = viewChild.required(AvPopover);
  dismissable = signal(true);
  escape = signal(true);
  focus = signal(true);
  shows = 0;
  hides = 0;
}

@Component({
  imports: [AvPopover],
  template: `<button (click)="panel.show($event)">Open template</button>
    <av-popover #panel ariaLabel="Template"
      ><ng-template #content let-close="close">
        <button class="custom" (click)="close()">Custom close</button>
      </ng-template></av-popover
    >`,
})
class TemplateHost {}

describe('AvPopover', () => {
  // Simulate the native top-layer methods: geometry and events are tested separately.
  const originals = ['showPopover', 'hidePopover'].map(
    (name) => [name, Object.getOwnPropertyDescriptor(HTMLElement.prototype, name)] as const,
  );
  beforeEach(() => {
    HTMLElement.prototype.showPopover = vi.fn();
    HTMLElement.prototype.hidePopover = vi.fn();
    TestBed.configureTestingModule({ imports: [Host, TemplateHost] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(HTMLElement.prototype, name, descriptor);
      else Reflect.deleteProperty(HTMLElement.prototype, name);
    }
  });

  async function setup(open = true) {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const trigger = root.querySelector<HTMLButtonElement>('#first')!;
    const panel = root.querySelector<HTMLElement>('[popover]')!;
    trigger.focus();
    if (open) {
      trigger.click();
      await fixture.whenStable();
    }
    return { fixture, root, trigger, panel, host: fixture.componentInstance };
  }

  it('opens, links the trigger, focuses content and restores original attributes on close', async () => {
    const { fixture, host, trigger, panel } = await setup();
    expect(host.popover().visible()).toBe(true);
    expect(HTMLElement.prototype.showPopover).toHaveBeenCalledOnce();
    expect(trigger.getAttribute('aria-controls')).toBe('test-popover');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(panel.getAttribute('aria-label')).toBe('Quick details');
    expect(document.activeElement).toBe(panel.querySelector('input'));
    panel.querySelector<HTMLButtonElement>('.done')!.click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-controls')).toBe('existing');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.hasAttribute('aria-haspopup')).toBe(false);
    expect(host.hides).toBe(1);
    expect(host.shows).toBe(1);
    host.popover().hide();
    expect(host.hides).toBe(1);
  });

  it('toggles and retargets while preserving projected form state', async () => {
    const { fixture, root, host, trigger, panel } = await setup();
    panel.querySelector('input')!.value = 'Draft note';
    trigger.click();
    await fixture.whenStable();
    expect(host.popover().visible()).toBe(false);
    trigger.click();
    await fixture.whenStable();
    const second = root.querySelector<HTMLButtonElement>('#second')!;
    second.click();
    await fixture.whenStable();
    expect(host.popover().visible()).toBe(true);
    expect(second.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(panel.querySelector('input')!.value).toBe('Draft note');
    second.click();
    await fixture.whenStable();
    expect(host.shows).toBe(3);
  });

  it('ignores inside clicks and respects outside-dismissal settings without stealing focus', async () => {
    const { fixture, root, host, panel } = await setup();
    panel.dispatchEvent(new Event('pointerdown', { bubbles: true, composed: true }));
    expect(host.popover().visible()).toBe(true);
    host.dismissable.set(false);
    await fixture.whenStable();
    const outside = root.querySelector<HTMLButtonElement>('#outside')!;
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(host.popover().visible()).toBe(true);
    host.dismissable.set(true);
    await fixture.whenStable();
    outside.focus();
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    expect(host.popover().visible()).toBe(false);
    expect(document.activeElement).toBe(outside);
  });

  it('respects Escape and focusOnShow, and closes with the optional close button', async () => {
    const { fixture, host, trigger, panel } = await setup(false);
    host.focus.set(false);
    host.escape.set(false);
    trigger.click();
    await fixture.whenStable();
    expect(document.activeElement).toBe(trigger);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(host.popover().visible()).toBe(true);
    panel.querySelector<HTMLButtonElement>('[aria-label="Close popover"]')!.click();
    await fixture.whenStable();
    expect(host.popover().visible()).toBe(false);
    host.escape.set(true);
    trigger.click();
    await fixture.whenStable();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(host.popover().visible()).toBe(false);
  });

  it('flips above and clamps against viewport edges, and realigns on scroll', async () => {
    const { fixture, trigger, panel } = await setup(false);
    const width = document.documentElement.clientWidth || window.innerWidth;
    const height = window.innerHeight;
    const anchor = vi
      .spyOn(trigger, 'getBoundingClientRect')
      .mockReturnValue({ left: width - 30, top: height - 50, bottom: height - 20 } as DOMRect);
    vi.spyOn(panel, 'getBoundingClientRect').mockReturnValue({
      width: 320,
      height: 200,
    } as DOMRect);
    trigger.click();
    await fixture.whenStable();
    expect(panel.dataset['placement']).toBe('above');
    expect(panel.style.left).toBe(`${width - 332}px`);
    expect(panel.style.top).toBe(`${height - 260}px`);
    anchor.mockReturnValue({ left: 100, top: 30, bottom: 60 } as DOMRect);
    document.dispatchEvent(new Event('scroll'));
    expect(panel.dataset['placement']).toBe('below');
    expect(panel.style.top).toBe('70px');
  });

  it('closes when its anchor is removed and cleans up listeners on destruction', async () => {
    const { fixture, host, trigger } = await setup();
    trigger.remove();
    await fixture.whenStable();
    expect(host.popover().visible()).toBe(false);
    const remove = vi.spyOn(document, 'removeEventListener');
    fixture.nativeElement.querySelector('#second').click();
    await fixture.whenStable();
    fixture.destroy();
    expect(remove).toHaveBeenCalledWith('scroll', expect.any(Function), true);
    expect(remove).toHaveBeenCalledWith('pointerdown', expect.any(Function), true);
    expect(remove).toHaveBeenCalledWith('keydown', expect.any(Function), true);
  });

  it('supports a content template close callback and an explicit target', async () => {
    const fixture = TestBed.createComponent(TemplateHost);
    await fixture.whenStable();
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    fixture.nativeElement.querySelector('.custom').click();
    await fixture.whenStable();
    expect(HTMLElement.prototype.hidePopover).toHaveBeenCalledOnce();
    const { fixture: other, host, trigger } = await setup(false);
    host.popover().show(new Event('click'), trigger);
    await other.whenStable();
    expect(host.popover().visible()).toBe(true);
  });
});
