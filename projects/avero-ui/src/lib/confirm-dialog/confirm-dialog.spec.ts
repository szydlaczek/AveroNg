import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvConfirmDialog } from './confirm-dialog';
import { AvConfirmationService } from './confirmation-service';

@Component({
  imports: [AvConfirmDialog],
  providers: [AvConfirmationService],
  template: `<button id="trigger">Open</button>
    <av-confirm-dialog inputId="default" [closeOnEscape]="escape()" (onHide)="hidden.push($event)" />
    <av-confirm-dialog key="custom" inputId="custom">
      <ng-template #headless let-item let-onAccept="onAccept" let-onReject="onReject">
        <p>{{ item.message }}</p>
        <button data-default-focus (click)="onReject()">No</button>
        <button class="custom-accept" (click)="onAccept()">Yes</button>
      </ng-template>
    </av-confirm-dialog>`,
})
class Host {
  escape = signal(true);
  hidden: string[] = [];
}

describe('AvConfirmDialog', () => {
  beforeEach(() => {
    // jsdom does not implement native modal behavior; browser owns focus trapping.
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    TestBed.configureTestingModule({ imports: [Host] });
  });

  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const service = fixture.debugElement.injector.get(AvConfirmationService);
    const trigger = root.querySelector<HTMLButtonElement>('#trigger')!;
    const dialog = root.querySelector<HTMLDialogElement>('#default')!;
    return { fixture, root, service, trigger, dialog };
  }

  it('opens, labels the dialog, focuses cancel and accepts exactly once', async () => {
    const { fixture, service, trigger, dialog } = await setup();
    const accept = vi.fn();
    trigger.setAttribute('aria-controls', 'original');
    trigger.focus();
    service.confirm({ target: trigger, header: 'Save?', message: 'Save the draft.', accept });
    await fixture.whenStable();
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-label')).toBe('Save?');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-controls')).toBe('default');
    expect(document.activeElement).toBe(dialog.querySelector('[data-default-focus]'));
    const button = dialog.querySelectorAll<HTMLButtonElement>('footer button')[1];
    button.click();
    button.click();
    await fixture.whenStable();
    expect(accept).toHaveBeenCalledTimes(1);
    expect(dialog.open).toBe(false);
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-controls')).toBe('original');
    expect(trigger.hasAttribute('aria-expanded')).toBe(false);
    expect(fixture.componentInstance.hidden).toEqual(['accept']);
  });

  it('isolates keyed requests and supports headless callbacks', async () => {
    const { fixture, service, dialog, root } = await setup();
    const accept = vi.fn();
    service.confirm({ key: 'custom', message: 'Custom request', accept });
    await fixture.whenStable();
    expect(dialog.open).toBe(false);
    const custom = root.querySelector<HTMLDialogElement>('#custom')!;
    expect(custom.open).toBe(true);
    expect(custom.textContent).toContain('Custom request');
    service.close();
    expect(custom.open).toBe(true);
    custom.querySelector<HTMLButtonElement>('.custom-accept')!.click();
    expect(accept).toHaveBeenCalledOnce();
    expect(custom.open).toBe(false);
  });

  it('distinguishes rejection, Escape dismissal and silent service closure', async () => {
    const { fixture, service, dialog } = await setup();
    const reject = vi.fn();
    service.confirm({ message: 'Continue?', reject });
    await fixture.whenStable();
    dialog.querySelector<HTMLButtonElement>('[data-default-focus]')!.click();
    expect(reject).toHaveBeenLastCalledWith('reject');
    service.confirm({ message: 'Continue?', reject });
    await fixture.whenStable();
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    expect(reject).toHaveBeenLastCalledWith('dismiss');
    service.confirm({ message: 'Continue?', reject });
    await fixture.whenStable();
    service.close();
    expect(reject).toHaveBeenCalledTimes(2);
    expect(dialog.open).toBe(false);
    expect(fixture.componentInstance.hidden).toEqual(['reject', 'dismiss', 'close']);
  });

  it('respects closeOnEscape and cleans up trigger state on destruction', async () => {
    const { fixture, service, dialog, trigger } = await setup();
    fixture.componentInstance.escape.set(false);
    const reject = vi.fn();
    service.confirm({ message: 'Continue?', target: trigger, reject });
    await fixture.whenStable();
    const event = new Event('cancel', { cancelable: true });
    dialog.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(dialog.open).toBe(true);
    fixture.destroy();
    expect(trigger.hasAttribute('aria-expanded')).toBe(false);
    expect(reject).not.toHaveBeenCalled();
    service.confirm({ message: 'After destruction' });
    expect(dialog.open).toBe(false);
  });

  it('allows an accept callback to open the next confirmation', async () => {
    const { fixture, service, dialog } = await setup();
    service.confirm({
      message: 'First',
      accept: () => service.confirm({ message: 'Second', position: 'bottomright' }),
    });
    await fixture.whenStable();
    dialog.querySelectorAll<HTMLButtonElement>('footer button')[1].click();
    await fixture.whenStable();
    expect(dialog.open).toBe(true);
    expect(dialog.textContent).toContain('Second');
    expect(dialog.getAttribute('data-position')).toBe('bottomright');
  });
});
