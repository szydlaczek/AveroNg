import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvDrawer } from './drawer';

@Component({
  imports: [AvDrawer],
  template: `<button id="trigger" (click)="visible.set(true)">Open</button>
    <av-drawer
      inputId="test-drawer"
      header="Edit project"
      [(visible)]="visible"
      [position]="position()"
      [closable]="closable()"
      [modal]="modal()"
      [closeOnEscape]="escape()"
      [dismissableMask]="dismissable()"
      height="240px"
      width="600px"
      [breakpoints]="breakpoints"
      (onShow)="shows = shows + 1"
      (onHide)="hides = hides + 1"
    >
      <input aria-label="Project name" data-default-focus />
      <ng-template #footer let-close="close"
        ><button class="done" (click)="close()">Done</button></ng-template
      >
    </av-drawer>`,
})
class Host {
  visible = signal(false);
  position = signal<'left' | 'right' | 'top' | 'bottom' | 'full'>('left');
  closable = signal(true);
  modal = signal(true);
  escape = signal(true);
  dismissable = signal(false);
  breakpoints = { '900px': '80vw', '600px': '90vw' };
  shows = 0;
  hides = 0;
}

@Component({
  imports: [AvDrawer],
  template: `<av-drawer inputId="headless" header="Welcome" [(visible)]="visible" [modal]="true">
    <ng-template #headless let-close="close"
      ><h2>Welcome</h2>
      <button (click)="close()">Continue</button></ng-template
    >
  </av-drawer>`,
})
class HeadlessHost {
  visible = signal(true);
}

@Component({
  imports: [AvDrawer],
  template: `<av-drawer header="Workspace" [(visible)]="visible">
    <ng-template #header><strong>Custom heading</strong></ng-template>
    <ng-template #content let-close="close"
      ><button class="content-close" (click)="close()">Close content</button></ng-template
    >
    <p class="fallback">Fallback content</p>
  </av-drawer>`,
})
class TemplateHost {
  visible = signal(true);
}

describe('AvDrawer', () => {
  const originals = ['show', 'showModal', 'close'].map(
    (name) => [name, Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name)] as const,
  );
  let media: Map<string, { matches: boolean; listeners: Set<() => void> }>;

  beforeEach(() => {
    HTMLDialogElement.prototype.show = vi.fn(function (this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.showModal = vi.fn(function (this: HTMLDialogElement) {
      this.open = true;
    });
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.open = false;
    });
    media = new Map();
    vi.stubGlobal('matchMedia', (query: string) => {
      const state = { matches: false, listeners: new Set<() => void>() };
      media.set(query, state);
      return {
        get matches() {
          return state.matches;
        },
        addEventListener: (_: string, listener: () => void) => state.listeners.add(listener),
        removeEventListener: (_: string, listener: () => void) => state.listeners.delete(listener),
      };
    });
    TestBed.configureTestingModule({ imports: [Host, HeadlessHost, TemplateHost] });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });
  afterAll(() => {
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, name, descriptor);
      else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
    }
  });

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const dialog = root.querySelector<HTMLDialogElement>('dialog')!;
    const trigger = root.querySelector<HTMLButtonElement>('#trigger')!;
    trigger.focus();
    trigger.click();
    await fixture.whenStable();
    return { fixture, root, dialog, trigger, host: fixture.componentInstance };
  }

  it('uses custom header and content templates with modal defaults and a close callback', async () => {
    const fixture = TestBed.createComponent(TemplateHost);
    await fixture.whenStable();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector('dialog')!;
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledOnce();
    expect(dialog.getAttribute('aria-label')).toBe('Workspace');
    expect(dialog.querySelector('header strong')?.textContent).toBe('Custom heading');
    expect(dialog.querySelector('.fallback')).toBeNull();
    dialog.querySelector<HTMLButtonElement>('.content-close')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.visible()).toBe(false);
    fixture.componentInstance.visible.set(true);
    await fixture.whenStable();
    dialog.dispatchEvent(new MouseEvent('click', { clientX: -1, clientY: -1 }));
    expect(fixture.componentInstance.visible()).toBe(false);
  });

  it('closes on Escape by default and ignores clicks inside the drawer', async () => {
    const { fixture, dialog, host } = await setup();
    host.dismissable.set(true);
    await fixture.whenStable();
    dialog.querySelector('input')!.click();
    expect(host.visible()).toBe(true);
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(host.visible()).toBe(false);
    expect(host.hides).toBe(1);
  });

  it('opens modally, labels the dialog, focuses content and syncs template closure', async () => {
    const { fixture, dialog, trigger, host } = await setup();
    expect(dialog.open).toBe(true);
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalledOnce();
    expect(dialog.getAttribute('aria-labelledby')).toBe('test-drawer-title');
    expect(document.activeElement).toBe(dialog.querySelector('input'));
    dialog.querySelector<HTMLButtonElement>('.done')!.click();
    await fixture.whenStable();
    expect(host.visible()).toBe(false);
    expect(dialog.open).toBe(false);
    expect(host.shows).toBe(1);
    expect(host.hides).toBe(1);
    expect(document.activeElement).toBe(trigger);
  });

  it('closes from the parent and preserves projected form state on reopen', async () => {
    const { fixture, dialog, host } = await setup();
    dialog.querySelector('input')!.value = 'Draft';
    host.visible.set(false);
    await fixture.whenStable();
    expect(dialog.open).toBe(false);
    host.visible.set(true);
    await fixture.whenStable();
    expect(dialog.querySelector('input')!.value).toBe('Draft');
    expect(host.shows).toBe(2);
    expect(host.hides).toBe(1);
  });

  it('respects Escape and mask settings', async () => {
    const { fixture, dialog, host } = await setup();
    host.escape.set(false);
    await fixture.whenStable();
    const cancel = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(cancel);
    expect(cancel.defaultPrevented).toBe(true);
    dialog.dispatchEvent(new MouseEvent('click', { clientX: -1, clientY: -1 }));
    expect(dialog.open).toBe(true);
    host.dismissable.set(true);
    await fixture.whenStable();
    dialog.dispatchEvent(new MouseEvent('click', { clientX: -1, clientY: -1 }));
    expect(host.visible()).toBe(false);
    expect(host.hides).toBe(1);
  });

  it('switches to non-modal without duplicate lifecycle events and supports Escape', async () => {
    const { fixture, dialog, host } = await setup();
    host.modal.set(false);
    await fixture.whenStable();
    expect(HTMLDialogElement.prototype.show).toHaveBeenCalledOnce();
    expect(dialog.hasAttribute('aria-modal')).toBe(false);
    dialog.dispatchEvent(new Event('close')); // Old queued close event must not hide the reopened dialog.
    expect(host.visible()).toBe(true);
    expect(host.shows).toBe(1);
    expect(host.hides).toBe(0);
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(host.visible()).toBe(false);
    expect(host.hides).toBe(1);
  });

  it('synchronizes native form closure', async () => {
    const { fixture, dialog, host } = await setup();
    dialog.close();
    dialog.dispatchEvent(new Event('close'));
    await fixture.whenStable();
    expect(host.visible()).toBe(false);
    expect(host.hides).toBe(1);
  });

  it('updates edge and full-screen positions without reopening and respects closable', async () => {
    const { fixture, dialog, host } = await setup();
    for (const position of ['left', 'right', 'top', 'bottom', 'full'] as const) {
      host.position.set(position);
      await fixture.whenStable();
      expect(dialog.dataset['position']).toBe(position);
      expect(dialog.open).toBe(true);
    }
    expect(host.shows).toBe(1);
    expect(dialog.style.height).toBe('240px');
    host.closable.set(false);
    await fixture.whenStable();
    expect(dialog.querySelector('[aria-label="Close drawer"]')).toBeNull();
    host.closable.set(true);
    await fixture.whenStable();
    dialog.querySelector<HTMLButtonElement>('[aria-label="Close drawer"]')!.click();
    expect(host.visible()).toBe(false);
  });

  it('uses the narrowest matching breakpoint and removes subscriptions on destruction', async () => {
    const { fixture, dialog, trigger } = await setup();
    expect(dialog.style.width).toBe('600px');
    for (const state of media.values()) state.matches = true;
    media.get('(max-width: 900px)')!.listeners.forEach((listener) => listener());
    expect(dialog.style.width).toBe('90vw');
    media.get('(max-width: 600px)')!.matches = false;
    media.get('(max-width: 600px)')!.listeners.forEach((listener) => listener());
    expect(dialog.style.width).toBe('80vw');
    fixture.destroy();
    expect(dialog.open).toBe(false);
    for (const state of media.values()) expect(state.listeners.size).toBe(0);
    expect(document.activeElement === trigger || !trigger.isConnected).toBe(true);
  });

  it('supports initially visible headless content and its close callback', async () => {
    const fixture = TestBed.createComponent(HeadlessHost);
    await fixture.whenStable();
    const dialog = (fixture.nativeElement as HTMLElement).querySelector<HTMLDialogElement>(
      'dialog',
    )!;
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-label')).toBe('Welcome');
    expect(dialog.querySelector('header')).toBeNull();
    dialog.querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.visible()).toBe(false);
  });
});
