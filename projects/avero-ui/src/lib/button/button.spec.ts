import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvButton, AvButtonSize, AvButtonVariant } from './button';

@Component({
  imports: [AvButton],
  template: `
    <form (submit)="submit($event)">
      <input name="name" value="Initial" />
      <button
        avButton
        class="custom"
        [variant]="variant()"
        [avSize]="size()"
        [disabled]="disabled()"
        (click)="clicks = clicks + 1"
      >
        <span>Save</span>
      </button>
      <button avButton type="submit">Submit</button>
      <button avButton type="reset">Reset</button>
      <button avButton disabled>Unavailable</button>
      <fieldset [disabled]="disabled()">
        <button avButton (click)="clicks = clicks + 1">Nested</button>
      </fieldset>
    </form>
  `,
})
class TestHost {
  readonly variant = signal<AvButtonVariant>('primary');
  readonly size = signal<AvButtonSize>('md');
  readonly disabled = signal(false);
  clicks = 0;
  submissions = 0;
  submit(event: Event): void {
    event.preventDefault();
    this.submissions++;
  }
}

describe('AvButton', () => {
  async function setup() {
    const fixture = TestBed.createComponent(TestHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    return {
      fixture,
      root,
      buttons: root.querySelectorAll('button'),
      host: fixture.componentInstance,
    };
  }

  it('preserves projected content, custom classes and native click events', async () => {
    const { buttons, host } = await setup();
    expect(buttons[0].querySelector('span')?.textContent).toBe('Save');
    expect(buttons[0].classList.contains('custom')).toBe(true);
    buttons[0].click();
    expect(host.clicks).toBe(1);
    expect(host.submissions).toBe(0);
    expect(buttons[0].type).toBe('button');
  });

  it('updates variants and sizes dynamically', async () => {
    const { buttons, host, fixture } = await setup();
    expect(buttons[0].dataset['avVariant']).toBe('primary');
    expect(buttons[0].dataset['avSize']).toBe('md');
    for (const variant of ['secondary', 'ghost', 'danger', 'primary'] as const) {
      host.variant.set(variant);
      await fixture.whenStable();
      expect(buttons[0].dataset['avVariant']).toBe(variant);
    }
    for (const size of ['sm', 'lg', 'md'] as const) {
      host.size.set(size);
      await fixture.whenStable();
      expect(buttons[0].dataset['avSize']).toBe(size);
    }
  });

  it('blocks native activation when disabled directly or by a fieldset', async () => {
    const { buttons, host, fixture } = await setup();
    expect(buttons[3].disabled).toBe(true);
    host.disabled.set(true);
    await fixture.whenStable();
    expect(buttons[0].disabled).toBe(true);
    expect(buttons[4].matches(':disabled')).toBe(true);
    buttons[0].click();
    buttons[4].click();
    expect(host.clicks).toBe(0);
    host.disabled.set(false);
    await fixture.whenStable();
    buttons[0].click();
    buttons[4].click();
    expect(host.clicks).toBe(2);
  });

  it('supports explicit native submit and reset actions', async () => {
    const { buttons, host, root } = await setup();
    buttons[1].click();
    expect(host.submissions).toBe(1);
    const input = root.querySelector('input')!;
    input.value = 'Edited';
    buttons[2].click();
    expect(input.value).toBe('Initial');
    expect(host.submissions).toBe(1);
  });
});
