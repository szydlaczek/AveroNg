import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AvFloatLabel } from './float-label';
import { AvInput } from './input';

@Component({
  imports: [AvFloatLabel, AvInput, ReactiveFormsModule],
  template: `
    <av-float-label [label]="label()">
      <input avInput placeholder=" " [formControl]="control" />
    </av-float-label>
  `,
})
class TestHost {
  readonly label = signal('Email address');
  readonly control = new FormControl('initial@example.com', { nonNullable: true });
}

describe('AvFloatLabel', () => {
  it('associates the visible label with the projected native input', async () => {
    const fixture = TestBed.createComponent(TestHost);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(input.labels?.length).toBe(1);
    expect(input.labels?.[0].textContent).toContain('Email address');

    fixture.componentInstance.label.set('Work email');
    await fixture.whenStable();
    expect(input.labels?.[0].textContent).toContain('Work email');
  });

  it('preserves form values, reset and disabled state through content projection', async () => {
    const fixture = TestBed.createComponent(TestHost);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    const control = fixture.componentInstance.control;
    expect(input.value).toBe('initial@example.com');
    expect(input.placeholder).toBe(' ');

    input.value = 'edited@example.com';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(control.value).toBe('edited@example.com');

    control.reset('');
    await fixture.whenStable();
    expect(input.value).toBe('');

    control.setValue('restored@example.com');
    control.disable();
    await fixture.whenStable();
    expect(input.value).toBe('restored@example.com');
    expect(input.disabled).toBe(true);
    control.enable();
    await fixture.whenStable();
    expect(input.disabled).toBe(false);
  });
});
