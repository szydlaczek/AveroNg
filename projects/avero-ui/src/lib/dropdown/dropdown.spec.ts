import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AvDropdown, AvDropdownOption } from './dropdown';

@Component({
  imports: [AvDropdown, ReactiveFormsModule],
  template: `<av-dropdown
      inputId="city"
      label="City"
      [options]="options()"
      [formControl]="control"
      [filter]="filter()"
      showClear
      (onSelectedElement)="selections.push($event)"
    /><button id="outside">Outside</button>`,
})
class TestHost {
  readonly selections: (AvDropdownOption | null)[] = [];
  readonly control = new FormControl<string | null>(null);
  readonly filter = signal(false);
  readonly options = signal<AvDropdownOption<string>[]>([
    { label: 'Warsaw', value: 'waw' },
    { label: 'Unavailable', value: 'off', disabled: true },
    { label: 'London', value: 'lon' },
    { label: 'Paris', value: 'par' },
  ]);
}

@Component({
  imports: [AvDropdown, FormsModule],
  template: `<av-dropdown inputId="model" label="City" [options]="options" [(ngModel)]="value" />`,
})
class ModelHost {
  readonly value = signal<string | null>('lon');
  readonly options = [
    { label: 'London', value: 'lon' },
    { label: 'Warsaw', value: 'waw' },
  ];
}

describe('AvDropdown', () => {
  it('does not select anything when every option is disabled', async () => {
    const { fixture, host, trigger, key } = await setup();
    host.options.set([{ label: 'Unavailable', value: 'off', disabled: true }]);
    await fixture.whenStable();
    await key('Enter');
    await key('ArrowDown');
    await key('End');
    await key('Enter');
    expect(host.control.value).toBeNull();
    expect(host.selections).toEqual([]);
    expect(trigger.getAttribute('aria-activedescendant')).toBeNull();
  });
  it('emits the full option on click and keyboard selection, including reselection, and null on clear', async () => {
    const { fixture, root, trigger, host, key } = await setup();
    trigger.click();
    await fixture.whenStable();
    root.querySelector<HTMLElement>('#city-option-2')!.click();
    await fixture.whenStable();
    expect(host.selections).toEqual([host.options()[2]]);
    expect(host.control.value).toBe('lon');
    await key('Enter');
    await key('Enter');
    expect(host.selections).toEqual([host.options()[2], host.options()[2]]);
    root.querySelector<HTMLButtonElement>('.clear')!.click();
    await fixture.whenStable();
    expect(host.selections).toEqual([host.options()[2], host.options()[2], null]);
  });

  it('does not emit selection events for form updates, reset, disabled options or cancellation', async () => {
    const { fixture, root, host, key } = await setup();
    host.control.setValue('waw');
    await fixture.whenStable();
    host.control.reset();
    await fixture.whenStable();
    await key('Enter');
    root.querySelector<HTMLElement>('#city-option-1')!.click();
    await key('ArrowDown');
    await key('Escape');
    host.control.disable();
    await fixture.whenStable();
    await key('Enter');
    expect(host.selections).toEqual([]);
  });
  async function setup() {
    const fixture = TestBed.createComponent(TestHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const trigger = root.querySelector<HTMLButtonElement>('#city')!;
    const key = async (key: string, target: HTMLElement = trigger) => {
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await fixture.whenStable();
    };
    return { fixture, root, trigger, host: fixture.componentInstance, key };
  }

  it('navigates enabled options and selects with Enter', async () => {
    const { trigger, root, host, key } = await setup();
    await key('ArrowDown');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelector('[role="listbox"]')).not.toBeNull();
    await key('ArrowDown');
    expect(trigger.getAttribute('aria-activedescendant')).toBe('city-option-2');
    expect(host.control.value).toBeNull();
    await key('Enter');
    expect(host.control.value).toBe('lon');
    expect(host.control.dirty).toBe(true);
    expect(trigger.textContent).toContain('London');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('supports Home, End, Escape and Tab without committing a preview', async () => {
    const { host, trigger, key } = await setup();
    await key('Enter');
    await key('End');
    expect(trigger.getAttribute('aria-activedescendant')).toBe('city-option-3');
    await key('Home');
    expect(trigger.getAttribute('aria-activedescendant')).toBe('city-option-0');
    await key('Escape');
    expect(host.control.value).toBeNull();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await key('Enter');
    await key('Tab');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('selects by click, ignores disabled options and clears the value', async () => {
    const { fixture, root, trigger, host } = await setup();
    trigger.click();
    await fixture.whenStable();
    root.querySelector<HTMLElement>('#city-option-1')!.click();
    expect(host.control.value).toBeNull();
    root.querySelector<HTMLElement>('#city-option-3')!.click();
    await fixture.whenStable();
    expect(host.control.value).toBe('par');
    root.querySelector<HTMLButtonElement>('.clear')!.click();
    await fixture.whenStable();
    expect(host.control.value).toBeNull();
    expect(trigger.textContent).toContain('Select an option');
  });

  it('filters without changing the value, handles no results and selects the result', async () => {
    const { fixture, root, trigger, host, key } = await setup();
    host.filter.set(true);
    await fixture.whenStable();
    trigger.click();
    await fixture.whenStable();
    const search = root.querySelector<HTMLInputElement>('.search input')!;
    search.value = 'missing';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelector('[role="status"]')?.textContent?.trim()).toBe('No options found');
    expect(search.getAttribute('aria-activedescendant')).toBeNull();
    await key('Enter', search);
    expect(host.control.value).toBeNull();
    search.value = 'LON';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelectorAll('[role="option"]').length).toBe(1);
    await key('Enter', search);
    expect(host.control.value).toBe('lon');
  });

  it('updates from the form, resets and closes when disabled', async () => {
    const { fixture, host, trigger } = await setup();
    host.control.setValue('waw');
    await fixture.whenStable();
    expect(trigger.textContent).toContain('Warsaw');
    trigger.click();
    await fixture.whenStable();
    host.control.disable();
    await fixture.whenStable();
    expect(trigger.disabled).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    host.control.enable();
    host.control.reset();
    await fixture.whenStable();
    expect(trigger.disabled).toBe(false);
    expect(trigger.textContent).toContain('Select an option');
  });

  it('closes on outside interaction and marks the control touched', async () => {
    const { fixture, root, trigger, host } = await setup();
    trigger.click();
    await fixture.whenStable();
    root.querySelector('#outside')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(host.control.touched).toBe(true);
  });

  it('updates the selected label when options arrive and handles empty lists', async () => {
    const { fixture, host, root, trigger } = await setup();
    host.control.setValue('later');
    host.options.set([]);
    await fixture.whenStable();
    trigger.click();
    await fixture.whenStable();
    expect(root.querySelector('[role="status"]')).not.toBeNull();
    host.options.set([{ label: 'Loaded later', value: 'later' }]);
    await fixture.whenStable();
    expect(trigger.textContent).toContain('Loaded later');
    expect(root.querySelector('[role="option"]')?.getAttribute('aria-selected')).toBe('true');
  });

  it('supports ngModel in both directions', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const trigger = root.querySelector<HTMLButtonElement>('#model')!;
    expect(trigger.textContent).toContain('London');
    trigger.click();
    await fixture.whenStable();
    root.querySelector<HTMLElement>('#model-option-1')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('waw');
    fixture.componentInstance.value.set('lon');
    await fixture.whenStable();
    expect(trigger.textContent).toContain('London');
  });
});
