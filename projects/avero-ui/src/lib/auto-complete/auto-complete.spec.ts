import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { AvAutoComplete } from './auto-complete';

@Component({ imports: [AvAutoComplete, ReactiveFormsModule], template: `<av-auto-complete [formControl]="control" [suggestions]="['Poland', 'Canada']" [delay]="0" ariaLabel="Country" />` })
class Host { control = new FormControl<unknown>('Poland'); }

describe('AvAutoComplete', () => {
  function setup() {
    const fixture = TestBed.createComponent(AvAutoComplete);
    fixture.componentRef.setInput('delay', 0);
    const changes: unknown[] = [];
    fixture.componentInstance.registerOnChange(value => changes.push(value));
    return { fixture, changes };
  }
  function type(input: HTMLInputElement, text: string) { input.value = text; input.dispatchEvent(new Event('input')); }
  function key(input: HTMLInputElement, key: string) { input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })); }

  it('queries, navigates and selects an object without replacing it with its label', async () => {
    const { fixture, changes } = setup();
    const country = { name: 'Poland', code: 'PL' };
    fixture.componentRef.setInput('optionLabel', 'name');
    fixture.componentRef.setInput('suggestions', [country]);
    const queries: string[] = [];
    fixture.componentInstance.completeMethod.subscribe(event => queries.push(event.query));
    await fixture.whenStable();
    const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
    type(input, 'Pol');
    await fixture.whenStable();
    expect(queries).toEqual(['Pol']);
    expect(input.getAttribute('aria-expanded')).toBe('true');
    key(input, 'ArrowDown');
    await fixture.whenStable();
    expect(input.getAttribute('aria-activedescendant')).toContain('option-0');
    key(input, 'Enter');
    await fixture.whenStable();
    expect(changes.at(-1)).toBe(country);
    expect(input.value).toBe('Poland');
    expect(input.getAttribute('aria-expanded')).toBe('false');
  });

  it('validates forced selection on blur and marks the control touched', async () => {
    const { fixture, changes } = setup();
    fixture.componentRef.setInput('forceSelection', true);
    fixture.componentRef.setInput('suggestions', ['Poland']);
    let touched = 0;
    fixture.componentInstance.registerOnTouched(() => touched++);
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('input');
    type(input, 'poland');
    fixture.nativeElement.dispatchEvent(new FocusEvent('focusout'));
    await fixture.whenStable();
    expect(changes.at(-1)).toBe('Poland');
    expect(input.value).toBe('Poland');
    type(input, 'Unknown');
    fixture.nativeElement.dispatchEvent(new FocusEvent('focusout'));
    await fixture.whenStable();
    expect(changes.at(-1)).toBeNull();
    expect(input.value).toBe('');
    expect(touched).toBe(2);
  });

  it('excludes selected objects by key and removes the last chip with Backspace', async () => {
    const { fixture, changes } = setup();
    fixture.componentRef.setInput('multiple', true);
    fixture.componentRef.setInput('optionLabel', 'name');
    fixture.componentRef.setInput('dataKey', 'code');
    fixture.componentRef.setInput('dropdown', true);
    fixture.componentRef.setInput('suggestions', [{ name: 'Poland', code: 'PL' }, { name: 'Canada', code: 'CA' }]);
    fixture.componentInstance.writeValue([{ name: 'Poland', code: 'PL' }]);
    await fixture.whenStable();
    fixture.nativeElement.querySelector('.dropdown').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('[role="option"]').length).toBe(1);
    expect(fixture.nativeElement.querySelector('[role="option"]').textContent).toContain('Canada');
    key(fixture.nativeElement.querySelector('input'), 'Backspace');
    await fixture.whenStable();
    expect(changes.at(-1)).toEqual([]);
  });

  it('supports reactive form reset and disabled state', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('input');
    expect(input.value).toBe('Poland');
    type(input, 'Canada');
    expect(fixture.componentInstance.control.value).toBe('Canada');
    fixture.componentInstance.control.disable();
    await fixture.whenStable();
    expect(input.disabled).toBe(true);
    expect(input.getAttribute('aria-expanded')).toBe('false');
    fixture.componentInstance.control.reset();
    fixture.componentInstance.control.enable();
    await fixture.whenStable();
    expect(input.value).toBe('');
    expect(input.disabled).toBe(false);
  });

  it('cancels delayed searches after leaving the field', async () => {
    const { fixture } = setup();
    fixture.componentRef.setInput('delay', 30);
    const queries: string[] = [];
    fixture.componentInstance.completeMethod.subscribe(event => queries.push(event.query));
    await fixture.whenStable();
    type(fixture.nativeElement.querySelector('input'), 'Pol');
    fixture.nativeElement.dispatchEvent(new FocusEvent('focusout'));
    await new Promise(resolve => setTimeout(resolve, 50));
    expect(queries).toEqual([]);
  });

  it('uses the dropdown query mode and closes with Escape without selecting', async () => {
    const { fixture, changes } = setup();
    fixture.componentRef.setInput('dropdown', true);
    fixture.componentInstance.writeValue('Pol');
    const queries: string[] = [];
    fixture.componentInstance.completeMethod.subscribe(event => queries.push(event.query));
    await fixture.whenStable();
    fixture.nativeElement.querySelector('.dropdown').click();
    await fixture.whenStable();
    key(fixture.nativeElement.querySelector('input'), 'Escape');
    fixture.componentRef.setInput('dropdownMode', 'current');
    await fixture.whenStable();
    fixture.nativeElement.querySelector('.dropdown').click();
    expect(queries).toEqual(['', 'Pol']);
    expect(changes).toEqual([]);
  });
});
