import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AvSwitch, AvSwitchChangeEvent } from './switch';

@Component({
  imports: [AvSwitch, ReactiveFormsModule],
  template: `<av-switch
    label="Notifications"
    [formControl]="control"
    [readonly]="readonly()"
    (onChange)="events.push($event)"
  />`,
})
class TestHost {
  readonly control = new FormControl(false, {
    nonNullable: true,
    validators: [Validators.requiredTrue],
  });
  readonly readonly = signal(false);
  readonly events: AvSwitchChangeEvent[] = [];
}

@Component({
  imports: [AvSwitch, FormsModule],
  template: `<av-switch label="Updates" [(ngModel)]="enabled" />
    <fieldset disabled><av-switch label="Locked" [(ngModel)]="locked" /></fieldset>`,
})
class ModelHost {
  readonly enabled = signal(true);
  readonly locked = signal(false);
}

describe('AvSwitch', () => {
  async function setup() {
    const fixture = TestBed.createComponent(TestHost);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    return { fixture, input, host: fixture.componentInstance };
  }

  it('uses a labelled native switch and emits user changes once', async () => {
    const { fixture, input, host } = await setup();
    expect(input.getAttribute('role')).toBe('switch');
    expect(input.labels?.[0].textContent).toContain('Notifications');
    input.labels![0].click();
    await fixture.whenStable();
    expect(input.checked).toBe(true);
    expect(host.control.value).toBe(true);
    expect(host.control.valid).toBe(true);
    expect(host.control.dirty).toBe(true);
    expect(host.events.length).toBe(1);
    expect(host.events[0].checked).toBe(true);
    expect(host.events[0].originalEvent.type).toBe('change');
    input.click();
    await fixture.whenStable();
    expect(host.events[1].checked).toBe(false);
    input.dispatchEvent(new FocusEvent('blur'));
    expect(host.control.touched).toBe(true);
  });

  it('reflects form writes and reset without emitting a user event', async () => {
    const { fixture, input, host } = await setup();
    host.control.setValue(true);
    await fixture.whenStable();
    expect(input.checked).toBe(true);
    host.control.reset();
    await fixture.whenStable();
    expect(input.checked).toBe(false);
    expect(host.events).toEqual([]);
  });

  it('blocks disabled and read-only activation without losing the value', async () => {
    const { fixture, input, host } = await setup();
    host.control.disable();
    await fixture.whenStable();
    expect(input.disabled).toBe(true);
    input.click();
    expect(host.control.value).toBe(false);
    host.control.enable();
    host.readonly.set(true);
    await fixture.whenStable();
    expect(input.getAttribute('aria-readonly')).toBe('true');
    input.click();
    await fixture.whenStable();
    expect(input.checked).toBe(false);
    expect(host.events).toEqual([]);
    host.readonly.set(false);
    await fixture.whenStable();
    input.click();
    expect(host.control.value).toBe(true);
  });

  it('supports ngModel and native disabled fieldsets', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await fixture.whenStable();
    const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input');
    expect(inputs[0].checked).toBe(true);
    inputs[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.enabled()).toBe(false);
    fixture.componentInstance.enabled.set(true);
    await fixture.whenStable();
    expect(inputs[0].checked).toBe(true);
    expect(inputs[1].matches(':disabled')).toBe(true);
    inputs[1].click();
    expect(fixture.componentInstance.locked()).toBe(false);
  });
});
