import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import {
  AvColorPicker,
  AvColorPickerChangeEvent,
  AvColorPickerFormat,
  AvColorPickerValue,
} from './color-picker';
import { hsbToRgb, parseColor, rgbToHsb, toHex } from './color-picker-color';

@Component({
  imports: [AvColorPicker, ReactiveFormsModule],
  template: `<av-color-picker
      inputId="color"
      label="Brand"
      [formControl]="control"
      [format]="format()"
      [inline]="inline()"
      [readonly]="readonly()"
      defaultColor="989898"
      (onChange)="changes.push($event)"
      (onShow)="shows = shows + 1"
      (onHide)="hides = hides + 1"
    /><button id="outside">Outside</button>`,
})
class Host {
  readonly control = new FormControl<AvColorPickerValue | null>('ff0000');
  readonly format = signal<AvColorPickerFormat>('hex');
  readonly inline = signal(false);
  readonly readonly = signal(false);
  readonly changes: AvColorPickerChangeEvent[] = [];
  shows = 0;
  hides = 0;
}
@Component({
  imports: [AvColorPicker, FormsModule],
  template: `<av-color-picker inputId="model" label="Color" [(ngModel)]="value" inline />`,
})
class ModelHost {
  value = '00ff00';
}

describe('Color conversions', () => {
  it('converts primary, secondary and grayscale colors without losing HEX values', () => {
    for (const hex of [
      'ff0000',
      '00ff00',
      '0000ff',
      'ffff00',
      '00ffff',
      'ff00ff',
      '000000',
      'ffffff',
      '808080',
      '6466f1',
      '0f766e',
    ]) {
      expect(toHex(parseColor(hex)!)).toBe(hex);
      const rgb = hsbToRgb(parseColor(hex)!);
      expect(toHex(rgbToHsb(rgb))).toBe(hex);
    }
    expect(toHex(parseColor('#AbC')!)).toBe('aabbcc');
    expect(toHex({ h: 360, s: 100, b: 100 })).toBe('ff0000');
  });
  it('clamps finite channels and rejects malformed values', () => {
    expect(toHex(parseColor({ r: 300, g: -1, b: 0 })!)).toBe('ff0000');
    expect(parseColor({ h: 400, s: -1, b: 120 })).toEqual({ h: 360, s: 0, b: 100 });
    for (const value of [
      null,
      undefined,
      '',
      '#badhex',
      '12345',
      { r: NaN, g: 0, b: 0 },
      { h: 1, s: Infinity, b: 0 },
      { r: '0', g: 0, b: 0 },
    ])
      expect(parseColor(value)).toBeNull();
  });
});

describe('AvColorPicker', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const click = async (selector: string) => {
      root.querySelector<HTMLElement>(selector)!.click();
      await fixture.whenStable();
    };
    const edit = async (selector: string, value: string, type = 'input') => {
      const field = root.querySelector<HTMLInputElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event(type, { bubbles: true }));
      await fixture.whenStable();
    };
    return { fixture, root, click, edit, host: fixture.componentInstance };
  }
  it('opens a labeled dialog, focuses Hue and closes with Escape without reverting edits', async () => {
    const { root, click, edit, fixture, host } = await setup();
    await click('#color');
    expect(root.querySelector('[role="dialog"]')?.getAttribute('aria-labelledby')).toBe(
      'color-label',
    );
    expect(document.activeElement?.id).toBe('color-hue');
    await edit('#color-hue', '120');
    expect(host.control.value).toBe('00ff00');
    root
      .querySelector('#color-hue')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelector('.panel')).toBeNull();
    expect(document.activeElement?.id).toBe('color');
    expect(host.control.value).toBe('00ff00');
    expect(host.control.touched).toBe(true);
    expect([host.shows, host.hides]).toEqual([1, 1]);
  });
  it('emits RGB and HSB values and preserves hue while desaturated', async () => {
    const { host, fixture, click, edit } = await setup();
    host.format.set('rgb');
    await fixture.whenStable();
    await click('#color');
    await edit('#color-hue', '240');
    expect(host.control.value).toEqual({ r: 0, g: 0, b: 255 });
    host.format.set('hsb');
    await fixture.whenStable();
    await edit('#color-s', '0');
    await edit('#color-hue', '120');
    await edit('#color-s', '100');
    expect(host.control.value).toEqual({ h: 120, s: 100, b: 100 });
    expect(host.changes.at(-1)?.value).toEqual(host.control.value);
  });
  it('normalizes exact HEX input and rejects invalid edits', async () => {
    const { host, root, click, edit } = await setup();
    await click('#color');
    await edit('#color-hex', '#abc', 'change');
    expect(host.control.value).toBe('aabbcc');
    await edit('#color-hex', 'nope', 'change');
    expect(host.control.value).toBe('aabbcc');
    expect(root.querySelector<HTMLInputElement>('#color-hex')!.value).toBe('#aabbcc');
    expect(host.changes.length).toBe(1);
  });
  it('supports silent writes, resets and confirming a default color', async () => {
    const { host, root, fixture, click } = await setup();
    host.control.setValue('#123');
    await fixture.whenStable();
    expect(root.querySelector('#color')?.textContent).toContain('#112233');
    host.control.reset();
    await fixture.whenStable();
    expect(root.querySelector('.empty')).not.toBeNull();
    await click('#color');
    expect(host.control.value).toBeNull();
    expect(host.changes).toEqual([]);
    await click('.done');
    expect(host.control.value).toBe('989898');
    expect(host.control.valid).toBe(true);
  });
  it('disables the popup and inline controls through Angular forms', async () => {
    const { host, fixture, click, root, edit } = await setup();
    await click('#color');
    host.control.disable();
    await fixture.whenStable();
    expect(root.querySelector('.panel')).toBeNull();
    expect(root.querySelector<HTMLButtonElement>('#color')!.disabled).toBe(true);
    host.inline.set(true);
    await fixture.whenStable();
    expect([...root.querySelectorAll('input')].every((input) => input.disabled)).toBe(true);
    await edit('#color-hue', '120');
    expect(host.control.value).toBe('ff0000');
    expect(host.changes).toEqual([]);
  });
  it('keeps readonly controls unchanged and handles outside focus', async () => {
    const { host, fixture, click, root, edit } = await setup();
    await click('#color');
    root.querySelector('#outside')!.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelector('.panel')).toBeNull();
    expect(host.control.touched).toBe(true);
    host.readonly.set(true);
    host.inline.set(true);
    await fixture.whenStable();
    await edit('#color-hex', '#000000', 'change');
    expect(host.control.value).toBe('ff0000');
    expect(root.querySelector<HTMLInputElement>('#color-hex')!.readOnly).toBe(true);
  });
  it('maps pointer coordinates, clamps dragging and stops after cancellation', async () => {
    const { host, fixture, root } = await setup();
    host.inline.set(true);
    await fixture.whenStable();
    const plane = root.querySelector<HTMLElement>('.plane')!;
    vi.spyOn(plane, 'getBoundingClientRect').mockReturnValue({
      left: 10,
      top: 10,
      bottom: 110,
      right: 210,
      width: 200,
      height: 100,
      x: 10,
      y: 10,
      toJSON() {},
    });
    const pointer = async (type: string, x: number, y: number) => {
      plane.dispatchEvent(
        new MouseEvent(type, { clientX: x, clientY: y, button: 0, bubbles: true }),
      );
      await fixture.whenStable();
    };
    await pointer('pointerdown', 110, 60);
    expect(host.control.value).toBe('804040');
    await pointer('pointermove', 500, -100);
    expect(host.control.value).toBe('ff0000');
    await pointer('pointercancel', 500, -100);
    await pointer('pointermove', 10, 110);
    expect(host.control.value).toBe('ff0000');
    expect(host.control.touched).toBe(true);
  });
  it('confirms HEX with Enter and returns focus to the trigger', async () => {
    const { root, host, click, fixture } = await setup();
    await click('#color');
    const hex = root.querySelector<HTMLInputElement>('#color-hex')!;
    hex.value = '#0000ff';
    hex.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
    await fixture.whenStable();
    expect(host.control.value).toBe('0000ff');
    expect(root.querySelector('.panel')).toBeNull();
    expect(document.activeElement?.id).toBe('color');
  });
  it('binds inline ngModel and has native labeled keyboard controls', async () => {
    const fixture = TestBed.createComponent(ModelHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('[role="group"]')).not.toBeNull();
    expect(root.querySelector('.trigger')).toBeNull();
    const hue = root.querySelector<HTMLInputElement>('#model-hue')!;
    expect(hue.labels?.[0].textContent).toContain('Hue');
    hue.value = '240';
    hue.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.value).toBe('0000ff');
  });
});
