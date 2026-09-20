import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AvCheckbox } from './checkbox';

@Component({
  imports: [AvCheckbox, ReactiveFormsModule],
  template: `<av-checkbox
    label="Accept terms"
    [formControl]="control"
    [(indeterminate)]="mixed"
  />`,
})
class TestHost {
  readonly control = new FormControl(false, {
    nonNullable: true,
    validators: [Validators.requiredTrue],
  });
  readonly mixed = signal(false);
}

@Component({
  imports: [AvCheckbox, FormsModule],
  template: `<av-checkbox label="Email" [binary]="false" value="email" [(ngModel)]="selected" />
    <av-checkbox label="SMS" [binary]="false" value="sms" [(ngModel)]="selected" />
    <fieldset disabled><av-checkbox label="Unavailable" [(ngModel)]="checked" /></fieldset>`,
})
class GroupHost {
  readonly selected = signal<string[]>(['email']);
  readonly checked = signal(false);
}

describe('AvCheckbox', () => {
  async function setup() {
    const fixture = TestBed.createComponent(TestHost);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    return { fixture, input, host: fixture.componentInstance };
  }

  it('supports label clicks, requiredTrue validation and reset', async () => {
    const { fixture, host, input } = await setup();
    expect(input.labels?.[0].textContent).toContain('Accept terms');
    expect(host.control.invalid).toBe(true);
    input.labels![0].click();
    await fixture.whenStable();
    expect(input.checked).toBe(true);
    expect(host.control.value).toBe(true);
    expect(host.control.valid).toBe(true);
    expect(host.control.dirty).toBe(true);
    input.dispatchEvent(new FocusEvent('blur'));
    expect(host.control.touched).toBe(true);
    host.control.reset();
    await fixture.whenStable();
    expect(input.checked).toBe(false);
    expect(host.control.pristine).toBe(true);
  });

  it('reflects programmatic values without emitting changes', async () => {
    const { fixture, host, input } = await setup();
    const change = vi.fn();
    host.control.valueChanges.subscribe(change);
    host.control.setValue(true, { emitEvent: false });
    await fixture.whenStable();
    expect(input.checked).toBe(true);
    expect(change).not.toHaveBeenCalled();
  });

  it('blocks disabled activation and restores it after enabling', async () => {
    const { fixture, host, input } = await setup();
    host.control.disable();
    await fixture.whenStable();
    expect(input.disabled).toBe(true);
    input.click();
    expect(host.control.value).toBe(false);
    host.control.enable();
    await fixture.whenStable();
    input.click();
    expect(host.control.value).toBe(true);
  });

  it('clears indeterminate on user interaction and emits its updated state', async () => {
    const { fixture, host, input } = await setup();
    host.mixed.set(true);
    await fixture.whenStable();
    expect(input.indeterminate).toBe(true);
    input.click();
    await fixture.whenStable();
    expect(input.indeterminate).toBe(false);
    expect(host.mixed()).toBe(false);
    expect(host.control.value).toBe(true);
  });

  it('synchronizes group values without mutating the original array and respects fieldsets', async () => {
    const fixture = TestBed.createComponent(GroupHost);
    await fixture.whenStable();
    const inputs: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input');
    const original = fixture.componentInstance.selected();
    expect(inputs[0].checked).toBe(true);
    expect(inputs[1].checked).toBe(false);
    inputs[1].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.selected()).toEqual(['email', 'sms']);
    expect(original).toEqual(['email']);
    inputs[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.selected()).toEqual(['sms']);
    fixture.componentInstance.selected.set([]);
    await fixture.whenStable();
    expect(inputs[1].checked).toBe(false);
    expect(inputs[2].matches(':disabled')).toBe(true);
    inputs[2].click();
    expect(fixture.componentInstance.checked()).toBe(false);
  });
});
