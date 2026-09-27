import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvConfirmPopup } from './confirm-popup';
import { AvConfirmationService } from '../confirm-dialog/confirmation-service';

@Component({
  imports: [AvConfirmPopup],
  providers: [AvConfirmationService],
  template: `<button id="trigger">Open</button>
    <av-confirm-popup
      inputId="popup"
      [closeOnEscape]="escape()"
      [dismissable]="dismissable()"
      (onHide)="events.push($event)"
    />
    <av-confirm-popup key="custom" inputId="custom">
      <ng-template #headless let-item let-onAccept="onAccept">
        <p>{{ item.message }}</p>
        <button (click)="onAccept()">Yes</button>
      </ng-template>
    </av-confirm-popup>`,
})
class Host {
  escape = signal(true);
  dismissable = signal(true);
  events: string[] = [];
}

describe('AvConfirmPopup', () => {
  const originalShow = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'showModal');
  const originalClose = Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, 'close');
  beforeEach(() => {
    // jsdom has no native top layer; browser verification covers modal focus behavior.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    TestBed.configureTestingModule({ imports: [Host] });
  });
  afterEach(() => vi.restoreAllMocks());
  afterAll(() => {
    for (const [name, descriptor] of [
      ['showModal', originalShow],
      ['close', originalClose],
    ] as const) {
      if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, name, descriptor);
      else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
    }
  });

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const target = root.querySelector<HTMLButtonElement>('#trigger')!;
    const popup = root.querySelector<HTMLDialogElement>('#popup')!;
    const service = fixture.debugElement.injector.get(AvConfirmationService);
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      right: 200,
      top: 100,
      bottom: 140,
      width: 100,
      height: 40,
    } as DOMRect);
    vi.spyOn(popup, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 150,
      right: 420,
      bottom: 310,
      width: 320,
      height: 160,
    } as DOMRect);
    return { fixture, root, target, popup, service };
  }

  it('anchors below the target, sets ARIA and accepts exactly once', async () => {
    const { fixture, target, popup, service } = await setup();
    const accept = vi.fn();
    target.setAttribute('aria-controls', 'original');
    service.confirm({ target, message: 'Save?', accept });
    await fixture.whenStable();
    expect(popup.open).toBe(true);
    expect(popup.style.left).toBe('100px');
    expect(popup.style.top).toBe('150px');
    expect(target.getAttribute('aria-controls')).toBe('popup');
    expect(document.activeElement).toBe(popup.querySelector('[data-default-focus]'));
    const acceptButton = popup.querySelectorAll<HTMLButtonElement>('footer button')[1];
    acceptButton.click();
    acceptButton.click();
    expect(accept).toHaveBeenCalledOnce();
    expect(popup.open).toBe(false);
    expect(target.getAttribute('aria-controls')).toBe('original');
    expect(target.hasAttribute('aria-expanded')).toBe(false);
    expect(document.activeElement).toBe(target);
  });

  it('flips above near the bottom and clamps to the viewport on resize', async () => {
    const { fixture, target, popup, service } = await setup();
    vi.mocked(target.getBoundingClientRect).mockReturnValue({
      left: window.innerWidth - 50,
      top: window.innerHeight - 60,
      bottom: window.innerHeight - 20,
    } as DOMRect);
    service.confirm({ target, message: 'Continue?' });
    await fixture.whenStable();
    expect(popup.dataset['placement']).toBe('above');
    expect(popup.style.left).toBe(`${window.innerWidth - 332}px`);
    expect(popup.style.top).toBe(`${window.innerHeight - 230}px`);
    vi.mocked(target.getBoundingClientRect).mockReturnValue({
      left: -20,
      top: 40,
      bottom: 80,
    } as DOMRect);
    window.dispatchEvent(new Event('resize'));
    expect(popup.style.left).toBe('12px');
    expect(popup.style.top).toBe('90px');
    expect(popup.dataset['placement']).toBe('below');
  });

  it('ignores missing targets and isolates keys and headless actions', async () => {
    const { fixture, root, target, popup, service } = await setup();
    service.confirm({ message: 'No target' });
    await fixture.whenStable();
    expect(popup.open).toBe(false);
    const accept = vi.fn();
    service.confirm({ key: 'custom', target, message: 'Custom question', accept });
    await fixture.whenStable();
    const custom = root.querySelector<HTMLDialogElement>('#custom')!;
    expect(custom.open).toBe(true);
    expect(popup.open).toBe(false);
    service.close();
    expect(custom.open).toBe(true);
    custom.querySelector<HTMLButtonElement>('button')!.click();
    expect(accept).toHaveBeenCalledOnce();
  });

  it('distinguishes cancel, outside dismissal and silent close', async () => {
    const { fixture, target, popup, service } = await setup();
    const reject = vi.fn();
    service.confirm({ target, message: 'Continue?', reject });
    await fixture.whenStable();
    popup.querySelector<HTMLButtonElement>('[data-default-focus]')!.click();
    expect(reject).toHaveBeenLastCalledWith('reject');
    service.confirm({ target, message: 'Continue?', reject });
    await fixture.whenStable();
    popup.dispatchEvent(new MouseEvent('click', { clientX: 0, clientY: 0 }));
    expect(reject).toHaveBeenLastCalledWith('dismiss');
    service.confirm({ target, message: 'Continue?', reject });
    await fixture.whenStable();
    service.close();
    expect(reject).toHaveBeenCalledTimes(2);
    expect(fixture.componentInstance.events).toEqual(['reject', 'dismiss', 'close']);
  });

  it('honors dismissal settings, restores focus on Escape and cleans up on destruction', async () => {
    const { fixture, target, popup, service } = await setup();
    fixture.componentInstance.escape.set(false);
    fixture.componentInstance.dismissable.set(false);
    const reject = vi.fn();
    service.confirm({ target, message: 'Continue?', reject });
    await fixture.whenStable();
    popup.dispatchEvent(new Event('cancel', { cancelable: true }));
    popup.dispatchEvent(new MouseEvent('click', { clientX: 0, clientY: 0 }));
    expect(popup.open).toBe(true);
    fixture.componentInstance.escape.set(true);
    await fixture.whenStable();
    popup.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(reject).toHaveBeenCalledExactlyOnceWith('dismiss');
    expect(document.activeElement).toBe(target);
    service.confirm({ target, message: 'Again', reject });
    await fixture.whenStable();
    fixture.destroy();
    expect(popup.open).toBe(false);
    expect(target.hasAttribute('aria-expanded')).toBe(false);
    expect(reject).toHaveBeenCalledOnce();
    window.dispatchEvent(new Event('resize'));
  });
});
