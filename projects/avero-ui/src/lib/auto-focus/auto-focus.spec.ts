import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvAutoFocus } from './auto-focus';

@Component({
  imports: [AvAutoFocus],
  template: `<button id="other">Other</button>
    @if (visible()) {
      <input
        id="target"
        [avAutoFocus]="enabled()"
        [preventScroll]="preventScroll()"
        [disabled]="disabled()"
        [hidden]="hidden()"
      />
    }
    <p>{{ count() }}</p>`,
})
class Host {
  visible = signal(true);
  enabled = signal(true);
  preventScroll = signal(true);
  disabled = signal(false);
  hidden = signal(false);
  count = signal(0);
}
describe('AvAutoFocus', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
  });
  it('focuses after rendering without stealing focus during later updates', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(document.activeElement).toBe(root.querySelector('#target'));
    root.querySelector<HTMLButtonElement>('#other')!.focus();
    fixture.componentInstance.count.set(1);
    await fixture.whenStable();
    expect(document.activeElement).toBe(root.querySelector('#other'));
  });
  it('respects false and refocuses on a false-to-true transition', async () => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.enabled.set(false);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(document.activeElement).not.toBe(root.querySelector('#target'));
    fixture.componentInstance.enabled.set(true);
    await fixture.whenStable();
    expect(document.activeElement).toBe(root.querySelector('#target'));
  });
  it('focuses newly created conditional content and forwards scroll preferences', async () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.visible.set(false);
    await fixture.whenStable();
    fixture.componentInstance.visible.set(true);
    await fixture.whenStable();
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
    focus.mockClear();
    fixture.componentInstance.preventScroll.set(false);
    await fixture.whenStable();
    expect(focus).not.toHaveBeenCalled();
    fixture.componentInstance.enabled.set(false);
    await fixture.whenStable();
    fixture.componentInstance.enabled.set(true);
    await fixture.whenStable();
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: false });
  });
  it('does not attempt to focus disabled or hidden elements', async () => {
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    expect(focus).not.toHaveBeenCalled();
    fixture.componentInstance.visible.set(false);
    await fixture.whenStable();
    fixture.componentInstance.disabled.set(false);
    fixture.componentInstance.hidden.set(true);
    fixture.componentInstance.visible.set(true);
    await fixture.whenStable();
    expect(focus).not.toHaveBeenCalled();
  });
});
