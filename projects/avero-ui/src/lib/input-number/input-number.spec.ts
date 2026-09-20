import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AvInputNumber, AvInputNumberChangeEvent } from './input-number';

@Component({
  imports: [AvInputNumber, ReactiveFormsModule],
  template: `<av-input-number
    inputId="amount"
    label="Amount"
    [formControl]="control"
    [min]="0"
    [max]="1"
    [step]="0.1"
    showButtons
    [readonly]="locked()"
    (onChange)="events.push($event)"
  />`,
})
class Host {
  readonly control = new FormControl<number | null>(0.2);
  readonly locked = signal(false);
  readonly events: AvInputNumberChangeEvent[] = [];
}
describe('AvInputNumber', () => {
  it('clamps negative input to the lower limit and disables decrement at zero', async () => {
    const { fixture, host, field, buttons } = await setup();
    field.value = '-5';
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(host.control.value).toBe(0);
    expect(field.value).toBe('0');
    expect(buttons[0].disabled).toBe(true);
    const count = host.events.length;
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(host.events.length).toBe(count);
  });

  it('starts an empty field at zero and emits only once for an unchanged blur', async () => {
    const { fixture, host, field, buttons } = await setup();
    host.control.reset();
    await fixture.whenStable();
    buttons[1].click();
    await fixture.whenStable();
    expect(host.control.value).toBe(0);
    field.dispatchEvent(new Event('blur'));
    expect(host.events).toHaveLength(1);
    expect(host.events[0].originalEvent.type).toBe('click');
  });

  it('preserves intermediate decimal input and does not round typed values to step', async () => {
    const { fixture, host, field } = await setup();
    field.value = '0.125';
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(host.control.value).toBe(0.125);
    expect(field.value).toBe('0.125');
    expect(host.events).toHaveLength(1);
  });

  it('normalizes non-finite programmatic values without emitting user changes', async () => {
    const { fixture, host, field } = await setup();
    for (const value of [NaN, Infinity, -Infinity]) {
      host.control.setValue(value);
      await fixture.whenStable();
      expect(field.value).toBe('');
    }
    expect(host.events).toEqual([]);
  });
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    return {
      fixture,
      host: fixture.componentInstance,
      field: root.querySelector('input')!,
      buttons: root.querySelectorAll('button'),
    };
  }
  it('steps decimal values without visible floating point artifacts and respects limits', async () => {
    const { fixture, host, field, buttons } = await setup();
    buttons[1].click();
    await fixture.whenStable();
    expect(host.control.value).toBe(0.3);
    expect(host.events[0].value).toBe(0.3);
    host.control.setValue(1);
    await fixture.whenStable();
    expect(buttons[1].disabled).toBe(true);
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(host.control.value).toBe(0.9);
  });
  it('accepts typed numbers and clamps on blur, with null for empty input', async () => {
    const { fixture, host, field } = await setup();
    field.value = '12';
    field.dispatchEvent(new Event('input'));
    expect(host.control.value).toBe(12);
    field.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(host.control.value).toBe(1);
    expect(field.value).toBe('1');
    expect(host.control.touched).toBe(true);
    field.value = '';
    field.dispatchEvent(new Event('input'));
    expect(host.control.value).toBeNull();
  });
  it('reflects programmatic values and reset without user events', async () => {
    const { fixture, host, field } = await setup();
    host.control.setValue(0.5);
    await fixture.whenStable();
    expect(field.value).toBe('0.5');
    host.control.reset();
    await fixture.whenStable();
    expect(field.value).toBe('');
    expect(host.events).toEqual([]);
  });
  it('blocks buttons and keyboard for disabled and readonly fields', async () => {
    const { fixture, host, field, buttons } = await setup();
    host.control.disable();
    await fixture.whenStable();
    expect(field.disabled).toBe(true);
    expect(buttons[0].disabled).toBe(true);
    host.control.enable();
    host.locked.set(true);
    await fixture.whenStable();
    expect(field.readOnly).toBe(true);
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    expect(host.control.value).toBe(0.2);
    expect(host.events).toEqual([]);
  });
});
