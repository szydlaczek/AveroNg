import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { assessPasswordStrength, AvPassword } from './password';

@Component({
  imports: [AvPassword, ReactiveFormsModule],
  template: `<av-password
    inputId="test-password"
    label="Account password"
    [formControl]="control"
    [floatingLabel]="floating()"
    [toggleMask]="toggle()"
    [feedback]="feedback()"
    [disabled]="disabled()"
  />`,
})
class TestHost {
  readonly control = new FormControl('Initial value', {
    nonNullable: true,
    validators: [Validators.required],
  });
  readonly floating = signal(false);
  readonly toggle = signal(true);
  readonly feedback = signal(true);
  readonly disabled = signal(false);
}

@Component({
  imports: [AvPassword, FormsModule],
  template: `<av-password inputId="model-password" [(ngModel)]="value" />`,
})
class ModelHost {
  readonly value = signal('Initial');
}

describe('AvPassword', () => {
  async function setup() {
    const fixture = TestBed.createComponent(TestHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    return {
      fixture,
      root,
      input: root.querySelector('input')!,
      toggle: root.querySelector('button')!,
      host: fixture.componentInstance,
    };
  }

  it('synchronizes reactive forms, preserves validation and resets the value', async () => {
    const { fixture, host, input } = await setup();
    expect(input.value).toBe('Initial value');
    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(host.control.value).toBe('');
    expect(host.control.dirty).toBe(true);
    expect(host.control.hasError('required')).toBe(true);
    host.control.setValue('Changed');
    await fixture.whenStable();
    expect(input.value).toBe('Changed');
    host.control.reset();
    await fixture.whenStable();
    expect(input.value).toBe('Initial value');
  });

  it('reveals without changing the form value and conceals on exit', async () => {
    const { fixture, host, root, input, toggle } = await setup();
    const change = vi.fn();
    host.control.valueChanges.subscribe(change);
    expect(input.type).toBe('password');
    toggle.click();
    await fixture.whenStable();
    expect(input.type).toBe('text');
    expect(toggle.getAttribute('aria-label')).toBe('Hide password');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    expect(change).not.toHaveBeenCalled();
    input.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: toggle }));
    await fixture.whenStable();
    expect(host.control.touched).toBe(false);
    expect(input.type).toBe('text');
    root.querySelector('.password')!.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    await fixture.whenStable();
    expect(host.control.touched).toBe(true);
    expect(input.type).toBe('password');
  });

  it('disables the input and toggle and does not reveal again after enabling', async () => {
    const { fixture, host, input, toggle } = await setup();
    toggle.click();
    await fixture.whenStable();
    host.control.disable();
    await fixture.whenStable();
    expect(input.disabled).toBe(true);
    expect(toggle.disabled).toBe(true);
    expect(input.type).toBe('password');
    host.control.enable();
    await fixture.whenStable();
    expect(input.disabled).toBe(false);
    expect(input.type).toBe('password');
    host.disabled.set(true);
    await fixture.whenStable();
    expect(input.disabled).toBe(true);
  });

  it('associates both label variants and removes the optional toggle', async () => {
    const { fixture, host, root, input } = await setup();
    expect(input.labels?.[0].textContent).toContain('Account password');
    host.floating.set(true);
    host.toggle.set(false);
    await fixture.whenStable();
    expect(input.labels?.[0].textContent).toContain('Account password');
    expect(input.placeholder).toBe(' ');
    expect(root.querySelector('button')).toBeNull();
    expect(input.type).toBe('password');
  });

  it('shows feedback on focus and dismisses it with Escape or feedback=false', async () => {
    const { fixture, host, root, input } = await setup();
    expect(root.querySelector('[role="status"]')).toBeNull();
    input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelector('[role="status"]')).not.toBeNull();
    expect(input.getAttribute('aria-describedby')).toBe('test-password-strength');
    input.value = 'abc';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelector('[role="status"]')?.textContent?.trim()).toBe('Weak');
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelector('[role="status"]')).toBeNull();
    expect(input.getAttribute('aria-describedby')).toBeNull();
    input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    host.feedback.set(false);
    await fixture.whenStable();
    expect(root.querySelector('[role="status"]')).toBeNull();
  });

  it('supports ngModel updates in both directions', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(input.value).toBe('Initial');
    input.value = 'Edited';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('Edited');
    fixture.componentInstance.value.set('Programmatic');
    await fixture.whenStable();
    expect(input.value).toBe('Programmatic');
  });

  it('gives predictable complexity hints without treating repetition as strong', () => {
    expect(assessPasswordStrength('')).toBe('empty');
    expect(assessPasswordStrength('abc')).toBe('weak');
    expect(assessPasswordStrength('a'.repeat(30))).toBe('weak');
    expect(assessPasswordStrength('abcdefgh')).toBe('medium');
    expect(assessPasswordStrength('A-long-phrase-42')).toBe('strong');
    expect(assessPasswordStrength('a long unique passphrase')).toBe('strong');
  });
});
