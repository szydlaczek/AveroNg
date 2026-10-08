import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AvCascadeSelect, AvCascadeSelectChangeEvent } from './cascade-select';

const countries = [
  {
    name: 'Poland',
    states: [
      {
        name: 'Mazovia',
        cities: [
          { cname: 'Warsaw', code: 'WAW' },
          { cname: 'Disabled', code: 'OFF', disabled: true },
          { cname: 'Radom', code: 'RDO' },
        ],
      },
    ],
  },
  {
    name: 'Disabled group',
    disabled: true,
    states: [{ name: 'Hidden', cities: [{ cname: 'Hidden', code: 'HID' }] }],
  },
  { name: 'Empty', states: [] },
];
@Component({
  imports: [AvCascadeSelect, ReactiveFormsModule],
  template: `<av-cascade-select
      inputId="city"
      label="City"
      [options]="options()"
      optionLabel="cname"
      optionValue="code"
      optionGroupLabel="name"
      [optionGroupChildren]="['states', 'cities']"
      [formControl]="control"
      showClear
      [loading]="loading()"
      (onChange)="changes.push($event)"
      (onSelectedElement)="selections.push($event)"
      (onClear)="clears.push($event)"
    >
      <ng-template #option let-option
        ><b>{{ option.name || option.cname }}</b></ng-template
      >
      <ng-template #value let-option>Chosen: {{ option.cname }}</ng-template>
      <ng-template #header>Destinations</ng-template
      ><ng-template #footer>Choose a city</ng-template> </av-cascade-select
    ><button id="outside">Outside</button>`,
})
class Host {
  readonly control = new FormControl<string | null>(null);
  readonly options = signal(countries);
  readonly loading = signal(false);
  readonly changes: AvCascadeSelectChangeEvent[] = [];
  readonly selections: unknown[] = [];
  readonly clears: Event[] = [];
}
@Component({
  imports: [AvCascadeSelect, FormsModule],
  template: `<av-cascade-select
    inputId="model"
    label="City"
    [options]="options"
    optionLabel="cname"
    dataKey="code"
    optionGroupLabel="name"
    [optionGroupChildren]="['states', 'cities']"
    [(ngModel)]="value"
  />`,
})
class ModelHost {
  readonly options = countries;
  value: unknown = { cname: 'Warsaw', code: 'WAW' };
}

describe('AvCascadeSelect', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const trigger = root.querySelector<HTMLButtonElement>('#city')!;
    const key = async (key: string) => {
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await fixture.whenStable();
    };
    const click = async (id: string) => {
      root.querySelector<HTMLElement>(id)!.click();
      await fixture.whenStable();
    };
    return { fixture, root, trigger, key, click, host: fixture.componentInstance };
  }
  it('navigates three levels, skips disabled leaves and selects only a leaf', async () => {
    const { key, host, trigger, root } = await setup();
    await key('Enter');
    await key('ArrowRight');
    await key('ArrowRight');
    expect(host.control.value).toBeNull();
    expect(root.querySelector('[role="tree"]')).not.toBeNull();
    expect(trigger.getAttribute('aria-activedescendant')).toBe('city-option-0-0-0');
    await key('ArrowDown');
    expect(trigger.getAttribute('aria-activedescendant')).toBe('city-option-0-0-2');
    await key('Enter');
    expect(host.control.value).toBe('RDO');
    expect(host.selections).toEqual([countries[0].states[0].cities[2]]);
    expect(host.changes[0].value).toBe('RDO');
    expect(trigger.textContent).toContain('Chosen: Radom');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });
  it('supports pointer selection, templates and clearing with form events', async () => {
    const { click, host, root } = await setup();
    await click('#city');
    expect(root.querySelector('.panel')?.textContent).toContain('Destinations');
    expect(root.querySelector('.option b')?.textContent).toBe('Poland');
    await click('#city-option-0');
    await click('#city-option-0-0');
    await click('#city-option-0-0-0');
    expect(host.control.value).toBe('WAW');
    await click('.clear');
    expect(host.control.value).toBeNull();
    expect(host.selections.at(-1)).toBeNull();
    expect(host.clears.length).toBe(1);
  });
  it('restores selected ancestors and returns to the parent without selecting', async () => {
    const { host, fixture, key, trigger } = await setup();
    host.control.setValue('WAW');
    await fixture.whenStable();
    await key('Enter');
    expect(trigger.getAttribute('aria-activedescendant')).toBe('city-option-0-0-0');
    await key('ArrowLeft');
    expect(trigger.getAttribute('aria-activedescendant')).toBe('city-option-0-0');
    await key('Escape');
    expect(host.control.value).toBe('WAW');
    expect(host.changes).toEqual([]);
    host.control.reset();
    await fixture.whenStable();
    expect(trigger.textContent).toContain('Select an option');
  });
  it('blocks disabled groups, empty groups, disabled forms and loading', async () => {
    const { host, fixture, click, key, root, trigger } = await setup();
    await click('#city');
    await click('#city-option-1');
    expect(root.querySelector('#city-option-1-0')).toBeNull();
    await key('End');
    await key('Enter');
    expect(host.control.value).toBeNull();
    expect(host.changes).toEqual([]);
    host.control.disable();
    await fixture.whenStable();
    expect(trigger.disabled).toBe(true);
    expect(root.querySelector('.panel')).toBeNull();
    host.control.enable();
    host.loading.set(true);
    await fixture.whenStable();
    await key('Enter');
    expect(root.querySelector('.panel')).toBeNull();
    expect(trigger.getAttribute('aria-busy')).toBe('true');
  });
  it('handles async options and removal while open without stale active descendants', async () => {
    const { host, fixture, key, trigger, root } = await setup();
    host.options.set([]);
    host.control.setValue('WAW');
    await fixture.whenStable();
    await key('Enter');
    expect(trigger.getAttribute('aria-activedescendant')).toBeNull();
    expect(root.textContent).toContain('No options found');
    host.options.set(countries);
    await fixture.whenStable();
    expect(trigger.textContent).toContain('Warsaw');
    await key('ArrowRight');
    await key('ArrowRight');
    host.options.set([]);
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-activedescendant')).toBeNull();
    expect(host.control.value).toBe('WAW');
    expect(host.changes).toEqual([]);
  });
  it('closes on Tab, outside pointer and blur and marks the form touched', async () => {
    const { key, host, root, fixture, trigger } = await setup();
    await key('Enter');
    await key('Tab');
    expect(root.querySelector('.panel')).toBeNull();
    await key('Enter');
    root.querySelector('#outside')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelector('.panel')).toBeNull();
    expect(host.control.touched).toBe(true);
    host.control.markAsUntouched();
    trigger.dispatchEvent(
      new FocusEvent('focusout', { bubbles: true, relatedTarget: root.querySelector('#outside') }),
    );
    expect(host.control.touched).toBe(true);
  });
  it('uses Home/End and initial-character search within the current level', async () => {
    const { key, trigger } = await setup();
    await key('Enter');
    await key('End');
    expect(trigger.getAttribute('aria-activedescendant')).toBe('city-option-2');
    await key('p');
    await key('ArrowRight');
    await key('ArrowRight');
    await key('End');
    expect(trigger.getAttribute('aria-activedescendant')).toBe('city-option-0-0-2');
    await key('Home');
    expect(trigger.getAttribute('aria-activedescendant')).toBe('city-option-0-0-0');
  });
  it('supports ngModel objects and dataKey equality', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const trigger = root.querySelector<HTMLButtonElement>('#model')!;
    expect(trigger.textContent).toContain('Warsaw');
    trigger.click();
    await fixture.whenStable();
    expect(root.querySelector('#model-option-0-0-0')?.getAttribute('aria-selected')).toBe('true');
    root.querySelector<HTMLElement>('#model-option-0-0-2')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value).toBe(countries[0].states[0].cities[2]);
  });
});
