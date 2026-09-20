import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AvTextarea } from './textarea';
import { AvFloatLabel } from '../input/float-label';

@Component({
  imports: [AvTextarea, AvFloatLabel, ReactiveFormsModule, FormsModule],
  template: `<av-float-label label="Notes">
      <textarea
        avTextarea
        placeholder=" "
        [formControl]="control"
        [autoResize]="auto()"
        rows="3"
      ></textarea></av-float-label
    ><textarea
      avTextarea
      aria-label="Message"
      [(ngModel)]="message"
      readonly
      maxlength="100"
    ></textarea>`,
})
class Host {
  readonly control = new FormControl('Initial notes', { nonNullable: true });
  readonly message = signal('Hello');
  readonly auto = signal(false);
}
describe('AvTextarea', () => {
  it('keeps manual height when auto resize is off', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const field: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea');
    field.style.height = '150px';
    field.value = 'Long text\n'.repeat(30);
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(field.style.height).toBe('150px');
    expect(fixture.componentInstance.control.value).toBe(field.value);
  });

  it('reflects template-driven updates and preserves multiline content', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    fixture.componentInstance.message.set('First line\nSecond line');
    await fixture.whenStable();
    const field: HTMLTextAreaElement =
      fixture.nativeElement.querySelector('[aria-label="Message"]');
    expect(field.value).toBe('First line\nSecond line');
    expect(field.readOnly).toBe(true);
  });
  it('preserves native forms, labels, input events and disabled state', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const fields: NodeListOf<HTMLTextAreaElement> =
      fixture.nativeElement.querySelectorAll('textarea');
    expect(fields[0].labels?.[0].textContent).toContain('Notes');
    expect(fields[0].value).toBe('Initial notes');
    fields[0].value = 'Changed';
    fields[0].dispatchEvent(new Event('input', { bubbles: true }));
    fields[0].dispatchEvent(new Event('blur'));
    expect(fixture.componentInstance.control.value).toBe('Changed');
    expect(fixture.componentInstance.control.touched).toBe(true);
    fixture.componentInstance.control.disable();
    await fixture.whenStable();
    expect(fields[0].disabled).toBe(true);
    fixture.componentInstance.control.reset();
    await fixture.whenStable();
    expect(fields[0].value).toBe('Initial notes');
    expect(fields[1].value).toBe('Hello');
    expect(fields[1].readOnly).toBe(true);
    expect(fields[1].maxLength).toBe(100);
  });
  it('resizes after form writes, shrinks after reset and restores manual height', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const field: HTMLTextAreaElement = fixture.nativeElement.querySelector('textarea');
    field.style.height = '90px';
    field.style.border = '1px solid';
    Object.defineProperties(field, {
      clientWidth: { get: () => 300 },
      offsetHeight: { get: () => 80 },
      scrollHeight: { get: () => (field.value.length > 30 ? 220 : 60) },
    });
    fixture.componentInstance.auto.set(true);
    await fixture.whenStable();
    expect(field.style.height).toBe('80px');
    fixture.componentInstance.control.setValue('A longer message. '.repeat(20));
    await fixture.whenStable();
    expect(field.style.height).toBe('222px');
    fixture.componentInstance.control.reset();
    await fixture.whenStable();
    expect(field.style.height).toBe('80px');
    fixture.componentInstance.auto.set(false);
    await fixture.whenStable();
    expect(field.style.height).toBe('90px');
  });
});
