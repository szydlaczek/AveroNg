import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ComponentDemo } from './component-demo';

describe('Input accessibility example', () => {
  it('associates label and feedback, identifies invalid email and clears errors after correction', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(ComponentDemo);
    await fixture.whenStable();
    const field = fixture.nativeElement.querySelector('#accessible-email') as HTMLInputElement;
    const form = field.closest('form')!;
    expect(field.labels?.[0].textContent).toContain('Email address (required)');
    expect(field.autocomplete).toBe('email');
    expect(field.getAttribute('aria-describedby')).toBe('email-help email-error');
    const submit = async () => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      await fixture.whenStable();
    };
    await submit();
    expect(field.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.nativeElement.querySelector('#email-error').textContent).toContain(
      'Enter your email address',
    );
    expect(document.activeElement).toBe(field);
    field.value = 'invalid';
    await submit();
    expect(fixture.nativeElement.querySelector('#email-error').textContent).toContain(
      'name@example.com',
    );
    field.value = 'person@example.com';
    field.dispatchEvent(new Event('input', { bubbles: true }));
    await submit();
    expect(field.hasAttribute('aria-invalid')).toBe(false);
    expect(fixture.nativeElement.querySelector('#email-error').textContent.trim()).toBe('');
    expect(form.querySelector('[role="status"]')?.textContent).toContain('Email accepted');
    fixture.destroy();
  });
});
