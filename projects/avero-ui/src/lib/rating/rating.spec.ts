import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { AvRating, AvRatingChangeEvent } from './rating';

@Component({
  imports: [AvRating, ReactiveFormsModule],
  template: `<av-rating
    [formControl]="control"
    [readonly]="readonly()"
    [stars]="stars()"
    (onChange)="events.push($event)"
  />`,
})
class Host {
  readonly control = new FormControl<number | null>(null, Validators.required);
  readonly readonly = signal(false);
  readonly stars = signal(5);
  readonly events: AvRatingChangeEvent[] = [];
}

describe('AvRating', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const buttons = () =>
      Array.from(fixture.nativeElement.querySelectorAll('button')) as HTMLButtonElement[];
    return { fixture, host: fixture.componentInstance, buttons };
  }
  it('updates forms and emits once for selection, while writes and reset stay silent', async () => {
    const { fixture, host, buttons } = await setup();
    buttons()[2].click();
    await fixture.whenStable();
    expect(host.control.value).toBe(3);
    expect(host.control.valid).toBe(true);
    expect(host.control.dirty).toBe(true);
    expect(buttons()[2].getAttribute('aria-checked')).toBe('true');
    buttons()[2].click();
    expect(host.events.length).toBe(1);
    buttons()[2].dispatchEvent(new FocusEvent('blur'));
    expect(host.control.touched).toBe(true);
    host.control.setValue(5);
    await fixture.whenStable();
    expect(buttons()[4].tabIndex).toBe(0);
    host.control.reset();
    await fixture.whenStable();
    expect(buttons().every((button) => button.getAttribute('aria-checked') === 'false')).toBe(true);
    expect(buttons()[0].tabIndex).toBe(0);
    expect(host.events.length).toBe(1);
  });
  it('wraps keyboard selection and moves focus to the selected star', async () => {
    const { fixture, host, buttons } = await setup();
    buttons()[0].dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowLeft', cancelable: true }),
    );
    await fixture.whenStable();
    expect(host.control.value).toBe(5);
    expect(document.activeElement).toBe(buttons()[4]);
    buttons()[4].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
    await fixture.whenStable();
    expect(host.control.value).toBe(1);
  });
  it('blocks read-only and disabled changes and supports a configurable count', async () => {
    const { fixture, host, buttons } = await setup();
    host.stars.set(10);
    host.readonly.set(true);
    await fixture.whenStable();
    expect(buttons().length).toBe(10);
    buttons()[3].click();
    buttons()[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End' }));
    expect(host.control.value).toBeNull();
    host.readonly.set(false);
    host.control.disable();
    await fixture.whenStable();
    expect(buttons().every((button) => button.disabled)).toBe(true);
    buttons()[3].click();
    expect(host.events).toEqual([]);
    host.control.enable();
    await fixture.whenStable();
    buttons()[9].click();
    expect(host.control.value).toBe(10);
  });
  it('supports ngModel and custom icons', async () => {
    @Component({
      imports: [AvRating, FormsModule],
      template: `<av-rating [(ngModel)]="value"
        ><ng-template #onicon>YES</ng-template><ng-template #officon>NO</ng-template></av-rating
      >`,
    })
    class ModelHost {
      value = 2;
    }
    const fixture = TestBed.createComponent(ModelHost);
    await fixture.whenStable();
    const buttons = fixture.nativeElement.querySelectorAll(
      'button',
    ) as NodeListOf<HTMLButtonElement>;
    expect(buttons[1].textContent).toContain('YES');
    expect(buttons[2].textContent).toContain('NO');
    buttons[3].click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value).toBe(4);
  });
});
