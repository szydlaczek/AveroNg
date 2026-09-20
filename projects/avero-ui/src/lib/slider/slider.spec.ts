import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AvSlider, AvSliderChangeEvent } from './slider';
@Component({
  imports: [AvSlider, ReactiveFormsModule],
  template: `<av-slider
    inputId="level"
    label="Level"
    [formControl]="control"
    [min]="min()"
    [max]="max()"
    [step]="step()"
    (onChange)="changes.push($event)"
    (onSlideEnd)="ends.push($event)"
  />`,
})
class Host {
  readonly control = new FormControl<number | null>(0.4);
  readonly min = signal(0);
  readonly max = signal(1);
  readonly step = signal(0.1);
  readonly changes: AvSliderChangeEvent[] = [];
  readonly ends: AvSliderChangeEvent[] = [];
}
describe('AvSlider', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const field: HTMLInputElement = fixture.nativeElement.querySelector('input');
    return { fixture, field, host: fixture.componentInstance };
  }
  it('updates the form during input and emits a separate commit event', async () => {
    const { fixture, field, host } = await setup();
    expect(field.labels![0].textContent).toBe('Level');
    field.value = '0.7';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(host.control.value).toBe(0.7);
    expect(host.control.dirty).toBe(true);
    expect(host.changes).toHaveLength(1);
    expect(host.ends).toHaveLength(0);
    field.dispatchEvent(new Event('change'));
    expect(host.ends[0].value).toBe(0.7);
    expect(host.ends[0].originalEvent.type).toBe('change');
    expect(host.changes).toHaveLength(1);
    expect(host.control.touched).toBe(true);
  });
  it('normalizes programmatic values and reset for display without emitting', async () => {
    const { fixture, field, host } = await setup();
    for (const [value, expected] of [
      [5, '1'],
      [-5, '0'],
      [0.34, '0.3'],
      [null, '0'],
    ] as const) {
      host.control.setValue(value);
      await fixture.whenStable();
      expect(field.value).toBe(expected);
      expect(host.control.value).toBe(value);
    }
    expect(host.changes).toEqual([]);
    expect(host.ends).toEqual([]);
  });
  it('blocks disabled interaction and restores the previous value', async () => {
    const { fixture, field, host } = await setup();
    host.control.disable();
    await fixture.whenStable();
    expect(field.disabled).toBe(true);
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('change'));
    expect(host.changes).toEqual([]);
    expect(host.ends).toEqual([]);
    host.control.enable();
    await fixture.whenStable();
    expect(field.disabled).toBe(false);
    expect(field.value).toBe('0.4');
  });
  it('handles a non-divisible range, changing bounds and an invalid step', async () => {
    const { fixture, field, host } = await setup();
    host.step.set(0.3);
    host.control.setValue(1);
    await fixture.whenStable();
    expect(field.value).toBe('0.9');
    host.min.set(2);
    await fixture.whenStable();
    expect(field.disabled).toBe(true);
    expect(field.value).toBe('2');
    host.max.set(5);
    host.step.set(0);
    await fixture.whenStable();
    expect(field.step).toBe('1');
    expect(field.disabled).toBe(false);
  });
});
