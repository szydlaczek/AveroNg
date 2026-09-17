import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AvInput, AvInputSize } from './input';

@Component({
  imports: [AvInput],
  template: `
    <form>
      <input avInput name="example" value="Avero" [avSize]="size()" [disabled]="disabled()" />
      <input avInput disabled />
      <input avInput [size]="30" />
      <fieldset [disabled]="disabled()"><input avInput /></fieldset>
    </form>
  `,
})
class TestHost {
  readonly size = signal<AvInputSize>('md');
  readonly disabled = signal(false);
}

@Component({
  imports: [AvInput, ReactiveFormsModule],
  template: `<input avInput [formControl]="control" />`,
})
class ReactiveFormHost {
  readonly control = new FormControl('Initial value', {
    nonNullable: true,
    validators: [Validators.required],
  });
}

@Component({
  imports: [AvInput, FormsModule],
  template: `<input avInput [(ngModel)]="value" />`,
})
class TemplateFormHost {
  readonly value = signal('Initial value');
}

describe('AvInput', () => {
  async function setup() {
    const fixture = TestBed.createComponent(TestHost);
    await fixture.whenStable();
    const form: HTMLFormElement = fixture.nativeElement.querySelector('form');
    const inputs = form.querySelectorAll('input');
    return { fixture, form, inputs };
  }

  it('changes visual size without taking over native size', async () => {
    const { fixture, inputs } = await setup();
    expect(inputs[0].getAttribute('data-av-size')).toBe('md');
    for (const size of ['sm', 'lg', 'md'] as const) {
      fixture.componentInstance.size.set(size);
      await fixture.whenStable();
      expect(inputs[0].getAttribute('data-av-size')).toBe(size);
    }
    expect(inputs[2].size).toBe(30);
    expect(inputs[2].getAttribute('data-av-size')).toBe('md');
  });

  it('keeps native disabled semantics and excludes disabled values from forms', async () => {
    const { fixture, form, inputs } = await setup();
    expect(inputs[1].disabled).toBe(true);
    expect(new FormData(form).get('example')).toBe('Avero');
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    expect(inputs[0].disabled).toBe(true);
    expect(inputs[3].matches(':disabled')).toBe(true);
    expect(new FormData(form).has('example')).toBe(false);
    fixture.componentInstance.disabled.set(false);
    await fixture.whenStable();
    expect(inputs[0].disabled).toBe(false);
    expect(inputs[3].matches(':disabled')).toBe(false);
    expect(new FormData(form).get('example')).toBe('Avero');
  });

  it('synchronizes reactive form values in both directions and tracks touched state', async () => {
    const fixture = TestBed.createComponent(ReactiveFormHost);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    const control = fixture.componentInstance.control;

    expect(input.value).toBe('Initial value');
    control.setValue('Updated from the form');
    await fixture.whenStable();
    expect(input.value).toBe('Updated from the form');

    input.value = 'Updated from the input';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(control.value).toBe('Updated from the input');
    expect(control.dirty).toBe(true);
    expect(control.touched).toBe(false);

    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(control.touched).toBe(true);

    input.value = '';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(control.hasError('required')).toBe(true);
  });

  it('follows reactive form disabled state and restores the value after enabling', async () => {
    const fixture = TestBed.createComponent(ReactiveFormHost);
    const control = fixture.componentInstance.control;
    control.disable();
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(input.disabled).toBe(true);

    control.enable();
    await fixture.whenStable();
    expect(input.disabled).toBe(false);
    expect(input.value).toBe('Initial value');

    control.disable();
    await fixture.whenStable();
    expect(input.disabled).toBe(true);
  });

  it('synchronizes template-driven form values in both directions', async () => {
    const fixture = TestBed.createComponent(TemplateFormHost);
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    expect(input.value).toBe('Initial value');

    input.value = 'User value';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('User value');

    fixture.componentInstance.value.set('Model value');
    await fixture.whenStable();
    expect(input.value).toBe('Model value');
  });
});
