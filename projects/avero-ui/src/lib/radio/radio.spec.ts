import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AvRadio } from './radio';

@Component({
  imports: [AvRadio, ReactiveFormsModule, FormsModule],
  template: `<fieldset>
      <legend>Plan</legend>
      <label
        ><input
          avRadio
          type="radio"
          name="plan"
          value="personal"
          [formControl]="plan"
          (change)="events.push($event)"
        />Personal</label
      >
      <label
        ><input
          avRadio
          type="radio"
          name="plan"
          value="team"
          [formControl]="plan"
          (change)="events.push($event)"
        />Team</label
      >
    </fieldset>
    <label
      ><input
        avRadio
        type="radio"
        name="delivery"
        value="standard"
        [(ngModel)]="delivery"
      />Standard</label
    >
    <label
      ><input
        avRadio
        type="radio"
        name="delivery"
        value="express"
        [(ngModel)]="delivery"
      />Express</label
    >
    <fieldset disabled>
      <input avRadio type="radio" name="locked" value="locked" aria-label="Locked" />
    </fieldset>`,
})
class Host {
  readonly plan = new FormControl<string | null>(null, Validators.required);
  readonly delivery = signal('standard');
  readonly events: Event[] = [];
}

describe('AvRadio', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const fields: NodeListOf<HTMLInputElement> = fixture.nativeElement.querySelectorAll('input');
    return { fixture, fields, host: fixture.componentInstance };
  }
  it('selects one option through its label and updates validation and touched state', async () => {
    const { fixture, fields, host } = await setup();
    expect(host.plan.invalid).toBe(true);
    fields[0].labels![0].click();
    await fixture.whenStable();
    expect(host.plan.value).toBe('personal');
    expect(host.plan.valid).toBe(true);
    fields[1].labels![0].click();
    await fixture.whenStable();
    expect(fields[0].checked).toBe(false);
    expect(fields[1].checked).toBe(true);
    expect(host.plan.value).toBe('team');
    fields[1].dispatchEvent(new Event('blur'));
    expect(host.plan.touched).toBe(true);
    expect(host.events).toHaveLength(2);
    fields[1].click();
    expect(host.events).toHaveLength(2);
  });
  it('synchronizes programmatic writes and reset without native change events', async () => {
    const { fixture, fields, host } = await setup();
    host.plan.setValue('team');
    await fixture.whenStable();
    expect(fields[1].checked).toBe(true);
    expect(fields[0].checked).toBe(false);
    host.plan.reset();
    await fixture.whenStable();
    expect(fields[0].checked || fields[1].checked).toBe(false);
    expect(host.plan.pristine).toBe(true);
    expect(host.events).toEqual([]);
  });
  it('keeps independent ngModel groups separate and supports writes in both directions', async () => {
    const { fixture, fields, host } = await setup();
    fields[0].click();
    fields[3].click();
    await fixture.whenStable();
    expect(host.plan.value).toBe('personal');
    expect(host.delivery()).toBe('express');
    expect(fields[0].checked).toBe(true);
    expect(fields[2].checked).toBe(false);
    host.delivery.set('standard');
    await fixture.whenStable();
    expect(fields[2].checked).toBe(true);
    expect(fields[3].checked).toBe(false);
  });
  it('blocks form-disabled groups and native disabled fieldsets', async () => {
    const { fixture, fields, host } = await setup();
    host.plan.disable();
    await fixture.whenStable();
    expect(fields[0].disabled && fields[1].disabled).toBe(true);
    fields[0].click();
    expect(host.plan.value).toBeNull();
    expect(fields[4].matches(':disabled')).toBe(true);
    fields[4].click();
    expect(fields[4].checked).toBe(false);
    host.plan.enable();
    await fixture.whenStable();
    fields[1].click();
    expect(host.plan.value).toBe('team');
  });
});
