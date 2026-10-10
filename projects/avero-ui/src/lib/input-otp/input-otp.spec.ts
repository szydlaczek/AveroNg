import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { AvInputOtp, AvInputOtpChangeEvent } from './input-otp';

@Component({
  imports: [AvInputOtp, ReactiveFormsModule],
  template: `<av-input-otp
    inputId="otp"
    label="Code"
    [length]="length()"
    [integerOnly]="numeric()"
    [readonly]="readonly()"
    [formControl]="control"
    (onChange)="edits.push($event)"
    (onComplete)="completed.push($event)"
  />`,
})
class Host {
  length = signal(4);
  numeric = signal(true);
  readonly = signal(false);
  control = new FormControl<string | null>(null, Validators.required);
  edits: AvInputOtpChangeEvent[] = [];
  completed: AvInputOtpChangeEvent[] = [];
}

describe('AvInputOtp', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const fields = () => Array.from(root.querySelectorAll<HTMLInputElement>('input'));
    const values = () => fields().map((field) => field.value);
    const edit = async (index: number, text: string) => {
      fields()[index].dispatchEvent(
        new InputEvent('beforeinput', {
          inputType: 'insertText',
          data: text,
          bubbles: true,
          cancelable: true,
        }),
      );
      await fixture.whenStable();
    };
    const key = async (index: number, value: string) => {
      fields()[index].dispatchEvent(
        new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true }),
      );
      await fixture.whenStable();
    };
    return { fixture, host: fixture.componentInstance, fields, values, edit, key };
  }
  it('preserves leading zeroes, filters non-digits and completes only a full code', async () => {
    const { host, fields, values, edit } = await setup();
    await edit(0, '0');
    expect(document.activeElement).toBe(fields()[1]);
    await edit(1, 'x');
    expect(host.control.value).toBe('0');
    expect(host.control.hasError('otp')).toBe(true);
    expect(host.completed).toHaveLength(0);
    await edit(1, '123');
    expect(values()).toEqual(['0', '1', '2', '3']);
    expect(host.control.value).toBe('0123');
    expect(host.control.valid).toBe(true);
    expect(host.completed).toHaveLength(1);
  });
  it('replaces the whole code when pasting at a later field and distributes partial pastes', async () => {
    const { fields, values, fixture, edit } = await setup();
    await edit(0, '1234');
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { getData: () => '09 87' } });
    fields()[2].dispatchEvent(event);
    await fixture.whenStable();
    expect(values()).toEqual(['0', '9', '8', '7']);
    await edit(1, '65');
    expect(values()).toEqual(['0', '6', '5', '7']);
  });
  it('navigates and deletes without shifting remaining cells', async () => {
    const { fields, values, edit, key, host } = await setup();
    await edit(0, '1234');
    await key(3, 'ArrowLeft');
    expect(document.activeElement).toBe(fields()[2]);
    await key(2, 'Delete');
    expect(values()).toEqual(['1', '2', '', '4']);
    expect(host.control.hasError('otp')).toBe(true);
    await key(2, 'Backspace');
    expect(values()).toEqual(['1', '', '', '4']);
    expect(document.activeElement).toBe(fields()[1]);
    await key(1, 'End');
    expect(document.activeElement).toBe(fields()[3]);
    await key(3, 'Home');
    expect(document.activeElement).toBe(fields()[0]);
  });
  it('writes and resets forms without user events and revalidates length changes', async () => {
    const { host, fixture, values, fields } = await setup();
    host.control.setValue('0123');
    await fixture.whenStable();
    expect(values().join('')).toBe('0123');
    expect(host.edits).toHaveLength(0);
    host.length.set(6);
    await fixture.whenStable();
    expect(fields()).toHaveLength(6);
    expect(host.control.hasError('otp')).toBe(true);
    host.control.reset();
    await fixture.whenStable();
    expect(values().join('')).toBe('');
    expect(host.control.hasError('required')).toBe(true);
    expect(host.completed).toHaveLength(0);
  });
  it('blocks mutations when readonly or disabled through a form', async () => {
    const { host, fixture, edit, key, fields } = await setup();
    await edit(0, '1234');
    host.readonly.set(true);
    await fixture.whenStable();
    await edit(0, '9');
    await key(0, 'Delete');
    expect(host.control.value).toBe('1234');
    host.readonly.set(false);
    host.control.disable();
    await fixture.whenStable();
    expect(fields().every((field) => field.disabled)).toBe(true);
    await edit(0, '9');
    expect(host.control.value).toBe('1234');
  });
  it('accepts autofill input and buffers composition until it ends', async () => {
    const { host, fixture, fields, values } = await setup();
    fields()[0].value = '0123';
    fields()[0].dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(host.control.value).toBe('0123');
    host.numeric.set(false);
    await fixture.whenStable();
    fields()[0].dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
    fields()[0].value = 'ą';
    fields()[0].dispatchEvent(new Event('input', { bubbles: true }));
    expect(host.control.value).toBe('0123');
    fields()[0].dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    await fixture.whenStable();
    expect(values()).toEqual(['ą', '1', '2', '3']);
  });
  it('marks touched only when focus leaves the group', async () => {
    const { host, fields, fixture } = await setup();
    fields()[0].dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: fields()[1] }),
    );
    await fixture.whenStable();
    expect(host.control.touched).toBe(false);
    fields()[1].dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: null }));
    await fixture.whenStable();
    expect(host.control.touched).toBe(true);
  });
});
