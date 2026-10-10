import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { AvInputMask, AvInputMaskEvent } from './input-mask';
import { compileMask, formatMask, parseMask } from './mask';

@Component({
  imports: [AvInputMask, ReactiveFormsModule],
  template: `<av-input-mask
    inputId="code"
    label="Code"
    [mask]="mask()"
    [unmask]="raw()"
    [autoClear]="autoClear()"
    [readonly]="readonly()"
    [formControl]="control"
    showClear
    (onInput)="edits.push($event)"
    (onComplete)="completed.push($event)"
    (onClear)="clears = clears + 1"
  />`,
})
class Host {
  readonly mask = signal('99-999');
  readonly raw = signal(false);
  readonly autoClear = signal(true);
  readonly readonly = signal(false);
  readonly control = new FormControl<string | null>(null, Validators.required);
  readonly edits: AvInputMaskEvent[] = [];
  readonly completed: AvInputMaskEvent[] = [];
  clears = 0;
}
describe('AvInputMask', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const input = root.querySelector<HTMLInputElement>('input')!;
    input.dispatchEvent(new FocusEvent('focus'));
    await fixture.whenStable();
    const edit = async (
      text: string | null,
      type = 'insertText',
      start = input.selectionStart ?? 0,
      end = start,
    ) => {
      input.setSelectionRange(start, end);
      input.dispatchEvent(
        new InputEvent('beforeinput', {
          inputType: type,
          data: text,
          bubbles: true,
          cancelable: true,
        }),
      );
      await fixture.whenStable();
    };
    const blur = async () => {
      input.dispatchEvent(new FocusEvent('blur'));
      await fixture.whenStable();
    };
    return { fixture, root, input, host: fixture.componentInstance, edit, blur };
  }
  it('formats input, skips literals and rejects invalid characters', async () => {
    const { input, host, edit } = await setup();
    await edit('1');
    await edit('x');
    await edit('2345');
    expect(input.value).toBe('12-345');
    expect(host.control.value).toBe('12-345');
    expect(host.control.valid).toBe(true);
    expect(host.completed.length).toBe(1);
    expect(host.completed[0].unmaskedValue).toBe('12345');
  });
  it('replaces a selection and deletes across a separator without shifting the tail', async () => {
    const { input, edit } = await setup();
    await edit('12345');
    await edit('98', 'insertText', 0, 2);
    expect(input.value).toBe('98-345');
    await edit(null, 'deleteContentBackward', 3);
    expect(input.value).toBe('9_-345');
    expect(input.selectionStart).toBe(1);
    await edit(null, 'deleteContentForward', 2);
    expect(input.value).toBe('9_-_45');
  });
  it('clears incomplete input on blur and marks touched', async () => {
    const { host, input, edit, blur } = await setup();
    await edit('12');
    expect(host.control.hasError('mask')).toBe(true);
    await blur();
    expect(input.value).toBe('');
    expect(host.control.value).toBeNull();
    expect(host.control.touched).toBe(true);
    expect(host.control.hasError('required')).toBe(true);
  });
  it('retains incomplete input with autoClear false and validates it', async () => {
    const { host, fixture, edit, blur, input } = await setup();
    host.autoClear.set(false);
    await fixture.whenStable();
    await edit('12');
    await blur();
    expect(input.value).toBe('12-___');
    expect(host.control.hasError('mask')).toBe(true);
  });
  it('allows optional suffixes without requiring them and emits raw values', async () => {
    const { host, fixture, edit, blur, input } = await setup();
    host.mask.set('99-99? x99');
    host.raw.set(true);
    await fixture.whenStable();
    await edit('1234', 'insertText', 0);
    await blur();
    expect(input.value).toBe('12-34');
    expect(host.control.value).toBe('1234');
    expect(host.control.valid).toBe(true);
    expect(host.completed.length).toBe(1);
  });
  it('supports formatted paste and overflow filtering', async () => {
    const { input, host, fixture } = await setup();
    const event = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'clipboardData', { value: { getData: () => '12-345678' } });
    input.dispatchEvent(event);
    await fixture.whenStable();
    expect(input.value).toBe('12-345');
    expect(host.control.value).toBe('12-345');
  });
  it('normalizes native input fallback and buffers IME composition', async () => {
    const { input, host, fixture } = await setup();
    input.dispatchEvent(new CompositionEvent('compositionstart'));
    input.value = '12345';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(host.control.value).toBeNull();
    input.dispatchEvent(new CompositionEvent('compositionend'));
    await fixture.whenStable();
    expect(input.value).toBe('12-345');
    expect(host.control.value).toBe('12-345');
  });
  it('keeps programmatic writes silent and clears through the button', async () => {
    const { host, fixture, root, input } = await setup();
    host.control.setValue('12345');
    await fixture.whenStable();
    expect(input.value).toBe('12-345');
    expect(host.edits).toEqual([]);
    root.querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();
    expect(host.control.value).toBeNull();
    expect(host.clears).toBe(1);
    host.control.setValue('98765');
    host.control.reset();
    await fixture.whenStable();
    expect(host.edits.length).toBe(1);
  });
  it('blocks disabled and readonly edits', async () => {
    const { host, fixture, edit, input } = await setup();
    host.control.disable();
    await fixture.whenStable();
    expect(input.disabled).toBe(true);
    await edit('12345');
    expect(host.control.value).toBeNull();
    host.control.enable();
    host.readonly.set(true);
    await fixture.whenStable();
    await edit('12345');
    expect(host.control.value).toBeNull();
    expect(input.readOnly).toBe(true);
  });
  it('handles mixed tokens, escaped literals and positional guides', () => {
    const slots = compileMask('a*-999-a999');
    expect(formatMask(parseMask('AZ123b456', slots, '_'), slots, '_', false)).toBe('AZ-123-b456');
    const date = compileMask('99/99/9999');
    expect(formatMask([], date, 'dd/mm/yyyy', true)).toBe('dd/mm/yyyy');
    expect(compileMask('\\9-99')[0].literal).toBe('9');
  });
});
