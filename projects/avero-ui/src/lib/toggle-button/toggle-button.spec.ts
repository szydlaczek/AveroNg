import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AvToggleButton, AvToggleButtonChangeEvent } from './toggle-button';

@Component({
  imports: [AvToggleButton, ReactiveFormsModule],
  template: `<av-toggle-button [formControl]="control" ariaLabel="Consent" onLabel="Accept" offLabel="Reject"
    onIcon="accepted" offIcon="rejected" [invalid]="control.invalid" (onChange)="events.push($event)" />`,
})
class Host {
  control = new FormControl(false, { nonNullable: true, validators: [Validators.requiredTrue] });
  events: AvToggleButtonChangeEvent[] = [];
}

@Component({
  imports: [AvToggleButton, FormsModule],
  template: `<av-toggle-button [(ngModel)]="value" ariaLabel="Setting" />
    <fieldset disabled><av-toggle-button [(ngModel)]="locked" ariaLabel="Locked" /></fieldset>`,
})
class ModelHost { value = true; locked = false; }

describe('AvToggleButton', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    return { fixture, button, host: fixture.componentInstance };
  }

  it('updates the form, pressed state, label and icon and emits once per activation', async () => {
    const { fixture, button, host } = await setup();
    expect(button.type).toBe('button');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.getAttribute('aria-invalid')).toBe('true');
    button.click();
    await fixture.whenStable();
    expect(host.control.value).toBe(true);
    expect(host.control.valid).toBe(true);
    expect(host.control.dirty).toBe(true);
    expect(button.getAttribute('aria-pressed')).toBe('true');
    expect(button.getAttribute('aria-label')).toBe('Consent');
    expect(button.getAttribute('aria-invalid')).toBeNull();
    expect(button.textContent).toContain('Accept');
    expect(button.querySelector('.accepted')).not.toBeNull();
    expect(host.events.length).toBe(1);
    expect(host.events[0].checked).toBe(true);
    button.click();
    await fixture.whenStable();
    expect(host.control.value).toBe(false);
    expect(button.textContent).toContain('Reject');
    button.dispatchEvent(new FocusEvent('blur'));
    expect(host.control.touched).toBe(true);
  });

  it('reflects writes and resets without emitting, and blocks disabled activation', async () => {
    const { fixture, button, host } = await setup();
    host.control.setValue(true);
    await fixture.whenStable();
    expect(button.getAttribute('aria-pressed')).toBe('true');
    host.control.disable();
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
    button.click();
    expect(host.control.value).toBe(true);
    host.control.enable();
    host.control.reset();
    await fixture.whenStable();
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(host.events).toEqual([]);
  });

  it('supports ngModel and disabled fieldsets', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await fixture.whenStable();
    const buttons: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('button');
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');
    buttons[0].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value).toBe(false);
    buttons[1].click();
    expect(fixture.componentInstance.locked).toBe(false);
  });
});
