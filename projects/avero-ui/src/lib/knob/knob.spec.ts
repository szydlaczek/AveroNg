import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AvKnob, AvKnobChangeEvent } from './knob';

@Component({
  imports: [AvKnob, ReactiveFormsModule],
  template: `<av-knob
    [formControl]="control"
    [min]="min()"
    [max]="max()"
    [step]="step()"
    [readonly]="readonly()"
    valueTemplate="{value}%"
    (onChange)="events.push($event)"
  />`,
})
class Host {
  readonly control = new FormControl(20, { nonNullable: true, validators: [Validators.min(30)] });
  readonly min = signal(0);
  readonly max = signal(100);
  readonly step = signal(5);
  readonly readonly = signal(false);
  readonly events: AvKnobChangeEvent[] = [];
}

describe('AvKnob', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const dial: HTMLElement = fixture.nativeElement.querySelector('[role="slider"]');
    const key = (key: string) =>
      dial.dispatchEvent(new KeyboardEvent('keydown', { key, cancelable: true }));
    return { fixture, host: fixture.componentInstance, dial, key };
  }
  it('handles keyboard steps, limits, validation and accessible values', async () => {
    const { fixture, host, dial, key } = await setup();
    key('ArrowUp');
    expect(host.control.value).toBe(25);
    key('ArrowRight');
    expect(host.control.valid).toBe(true);
    expect(host.control.dirty).toBe(true);
    key('PageUp');
    expect(host.control.value).toBe(80);
    key('PageDown');
    expect(host.control.value).toBe(30);
    key('End');
    key('ArrowUp');
    expect(host.control.value).toBe(100);
    expect(host.events.length).toBe(5);
    await fixture.whenStable();
    expect(dial.getAttribute('aria-valuetext')).toBe('100%');
    key('Home');
    expect(host.control.value).toBe(0);
    dial.dispatchEvent(new FocusEvent('blur'));
    expect(host.control.touched).toBe(true);
  });
  it('reflects writes and reset silently and blocks disabled or readonly input', async () => {
    const { fixture, host, dial, key } = await setup();
    host.control.setValue(65);
    await fixture.whenStable();
    expect(dial.getAttribute('aria-valuenow')).toBe('65');
    host.control.reset();
    host.control.disable();
    await fixture.whenStable();
    expect(dial.tabIndex).toBe(-1);
    key('End');
    expect(host.control.value).toBe(20);
    host.control.enable();
    host.readonly.set(true);
    await fixture.whenStable();
    key('End');
    expect(host.control.value).toBe(20);
    expect(host.events).toEqual([]);
  });
  it('supports fractional and negative ranges and non-divisible maximums', async () => {
    const { fixture, host, dial, key } = await setup();
    host.min.set(-1);
    host.max.set(1);
    host.step.set(0.3);
    host.control.setValue(-1);
    await fixture.whenStable();
    key('ArrowUp');
    expect(host.control.value).toBe(-0.7);
    key('End');
    expect(host.control.value).toBe(1);
    host.max.set(-1);
    await fixture.whenStable();
    expect(dial.getAttribute('aria-disabled')).toBe('true');
    expect(dial.getAttribute('aria-valuenow')).toBe('-1');
  });
  it('maps pointer dragging to the arc and stops after release', async () => {
    const { fixture, host, dial } = await setup();
    Object.defineProperty(dial, 'getBoundingClientRect', {
      value: () => ({ left: 0, top: 0, width: 100, height: 100 }),
    });
    Object.defineProperty(dial, 'setPointerCapture', { value: vi.fn() });
    Object.defineProperty(dial, 'hasPointerCapture', { value: () => true });
    Object.defineProperty(dial, 'releasePointerCapture', { value: vi.fn() });
    const pointer = (type: string, x: number, y: number) =>
      dial.dispatchEvent(
        new PointerEvent(type, {
          pointerId: 1,
          button: 0,
          clientX: x,
          clientY: y,
          cancelable: true,
        }),
      );
    pointer('pointerdown', 50, 0);
    expect(host.control.value).toBe(50);
    pointer('pointermove', 100, 50);
    expect(host.control.value).toBe(85);
    pointer('pointerup', 100, 50);
    expect(host.control.touched).toBe(true);
    pointer('pointermove', 0, 50);
    expect(host.control.value).toBe(85);
    host.readonly.set(true);
    await fixture.whenStable();
    pointer('pointerdown', 0, 50);
    expect(host.control.value).toBe(85);
  });
  it('supports ngModel and appearance inputs', async () => {
    @Component({
      imports: [AvKnob, FormsModule],
      template: `<av-knob
        [(ngModel)]="value"
        [size]="150"
        [strokeWidth]="6"
        valueTemplate="{value}%"
        valueColor="purple"
      />`,
    })
    class ModelHost {
      value = 40;
    }
    const fixture = TestBed.createComponent(ModelHost);
    await fixture.whenStable();
    const dial: HTMLElement = fixture.nativeElement.querySelector('[role="slider"]');
    expect(dial.style.width).toBe('150px');
    expect(dial.textContent).toContain('40%');
    dial.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await fixture.whenStable();
    expect(fixture.componentInstance.value).toBe(41);
  });
});
