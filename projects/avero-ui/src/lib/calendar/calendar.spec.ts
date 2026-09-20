import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AvCalendar } from './calendar';

@Component({
  imports: [AvCalendar, ReactiveFormsModule],
  template: `<av-calendar
    inputId="date"
    label="Date"
    [formControl]="control"
    [minDate]="minimum()"
    [maxDate]="maximum()"
    (onSelect)="events.push($event)"
  />`,
})
class Host {
  readonly control = new FormControl<Date | null>(new Date(2024, 1, 28, 15));
  readonly minimum = signal<Date | null>(null);
  readonly maximum = signal<Date | null>(null);
  readonly events: (Date | null)[] = [];
}

describe('AvCalendar', () => {
  it('changes months across the year boundary without selecting a date', async () => {
    const { fixture, host, trigger, button, root } = await setup();
    host.control.setValue(new Date(2024, 11, 31));
    await fixture.whenStable();
    trigger.click();
    await fixture.whenStable();
    button('Next month').click();
    await fixture.whenStable();
    expect(root.querySelector('strong')?.textContent).toBe('January 2025');
    button('Previous month').click();
    await fixture.whenStable();
    expect(root.querySelector('strong')?.textContent).toBe('December 2024');
    expect(host.control.value).toEqual(new Date(2024, 11, 31));
    expect(host.events).toEqual([]);
  });

  it('keeps keyboard navigation inside inclusive date limits', async () => {
    const { fixture, host, trigger, button, root } = await setup();
    host.minimum.set(new Date(2024, 1, 28));
    host.maximum.set(new Date(2024, 1, 29));
    await fixture.whenStable();
    trigger.click();
    await fixture.whenStable();
    button('Wednesday, 28 February 2024').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }),
    );
    await fixture.whenStable();
    expect(root.ownerDocument.activeElement).toBe(button('Wednesday, 28 February 2024'));
    button('Wednesday, 28 February 2024').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    );
    await fixture.whenStable();
    expect(root.ownerDocument.activeElement).toBe(button('Thursday, 29 February 2024'));
    expect(host.events).toEqual([]);
  });

  it('closes on focus leaving the control without committing a date', async () => {
    const { fixture, host, trigger, root } = await setup();
    trigger.click();
    await fixture.whenStable();
    root
      .querySelector('av-calendar')!
      .dispatchEvent(new FocusEvent('focusout', { relatedTarget: document.body, bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(host.control.touched).toBe(true);
    expect(host.events).toEqual([]);
  });

  it('copies incoming dates and handles invalid dates as an empty display', async () => {
    const { fixture, host, trigger } = await setup();
    const original = new Date(2024, 1, 29, 16);
    host.control.setValue(original);
    original.setDate(1);
    await fixture.whenStable();
    expect(trigger.textContent).toContain('29/02/2024');
    host.control.setValue(new Date(NaN));
    await fixture.whenStable();
    expect(trigger.textContent).toContain('Select a date');
    expect(host.events).toEqual([]);
  });
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const trigger = root.querySelector<HTMLButtonElement>('.trigger')!;
    const button = (label: string) =>
      root.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
    return { fixture, root, trigger, button, host: fixture.componentInstance };
  }
  it('selects leap day as a local Date and emits once', async () => {
    const { fixture, trigger, button, host, root } = await setup();
    expect(trigger.textContent).toContain('28/02/2024');
    trigger.click();
    await fixture.whenStable();
    expect(root.querySelector('[role="dialog"]')).not.toBeNull();
    button('Thursday, 29 February 2024').click();
    await fixture.whenStable();
    expect(host.control.value).toEqual(new Date(2024, 1, 29));
    expect(host.events).toEqual([new Date(2024, 1, 29)]);
    expect(host.events[0]).not.toBe(host.control.value);
    expect(host.control.touched).toBe(true);
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(root.ownerDocument.activeElement).toBe(trigger);
  });
  it('handles keyboard navigation across years and Escape without changing the value', async () => {
    const { fixture, trigger, button, host, root } = await setup();
    host.control.setValue(new Date(2024, 11, 31));
    await fixture.whenStable();
    trigger.click();
    await fixture.whenStable();
    button('Tuesday, 31 December 2024').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    await fixture.whenStable();
    expect(root.querySelector('strong')?.textContent).toContain('January 2025');
    expect(root.ownerDocument.activeElement).toBe(button('Wednesday, 1 January 2025'));
    button('Wednesday, 1 January 2025').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    );
    await fixture.whenStable();
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    expect(host.control.value).toEqual(new Date(2024, 11, 31));
    expect(host.events).toEqual([]);
  });
  it('enforces inclusive limits and bounds month navigation', async () => {
    const { fixture, trigger, button, host } = await setup();
    host.minimum.set(new Date(2024, 1, 28, 10));
    host.maximum.set(new Date(2024, 1, 29, 20));
    await fixture.whenStable();
    trigger.click();
    await fixture.whenStable();
    expect(button('Tuesday, 27 February 2024').disabled).toBe(true);
    expect(button('Wednesday, 28 February 2024').disabled).toBe(false);
    expect(button('Thursday, 29 February 2024').disabled).toBe(false);
    expect(button('Friday, 1 March 2024').disabled).toBe(true);
    expect(button('Previous month').disabled).toBe(true);
    expect(button('Next month').disabled).toBe(true);
    button('Tuesday, 27 February 2024').click();
    expect(host.events).toEqual([]);
  });
  it('clears through the API but keeps programmatic writes and reset silent', async () => {
    const { fixture, trigger, host, root } = await setup();
    trigger.click();
    await fixture.whenStable();
    Array.from(root.querySelectorAll<HTMLButtonElement>('button'))
      .find((button) => button.textContent?.trim() === 'Clear')!
      .click();
    await fixture.whenStable();
    expect(host.control.value).toBeNull();
    expect(host.events).toEqual([null]);
    host.control.setValue(new Date(2025, 2, 1));
    await fixture.whenStable();
    expect(trigger.textContent).toContain('01/03/2025');
    host.control.reset();
    await fixture.whenStable();
    expect(trigger.textContent).toContain('Select a date');
    expect(host.events).toEqual([null]);
  });
  it('closes when disabled and cannot reopen until enabled', async () => {
    const { fixture, trigger, host, root } = await setup();
    trigger.click();
    await fixture.whenStable();
    host.control.disable();
    await fixture.whenStable();
    expect(trigger.disabled).toBe(true);
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    trigger.click();
    await fixture.whenStable();
    expect(root.querySelector('[role="dialog"]')).toBeNull();
    host.control.enable();
    await fixture.whenStable();
    trigger.click();
    await fixture.whenStable();
    expect(root.querySelector('[role="dialog"]')).not.toBeNull();
    expect(host.events).toEqual([]);
  });
});
