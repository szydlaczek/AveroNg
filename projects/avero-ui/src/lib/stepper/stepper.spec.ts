import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  AvStepper,
  AvStepList,
  AvStep,
  AvStepPanels,
  AvStepPanel,
  AvStepItem,
  AvStepValue,
} from './stepper';

@Component({
  imports: [AvStepper, AvStepList, AvStep, AvStepPanels, AvStepPanel, AvStepItem],
  template: `<av-stepper
      #wizard
      inputId="test"
      [(value)]="value"
      [linear]="linear()"
      [disabled]="disabled()"
    >
      <av-step-list>
        <av-step [value]="0">First</av-step><av-step value="0">Second</av-step>
        <av-step [value]="2" disabled>Disabled</av-step><av-step [value]="3">Last</av-step>
      </av-step-list>
      <av-step-panels>
        <av-step-panel [value]="0"
          ><ng-template #content let-next="activateCallback">
            <input aria-label="Draft" /><button class="next" (click)="next('0')">Next</button>
            <button class="blocked" (click)="next(2)">Unavailable</button>
          </ng-template></av-step-panel
        >
        <av-step-panel value="0"
          ><ng-template #content let-next="activateCallback"
            ><input aria-label="Second draft" /><button class="back" (click)="next(0)">
              Back
            </button></ng-template
          ></av-step-panel
        >
        <av-step-panel [value]="2">Disabled content</av-step-panel>
        <av-step-panel [value]="3">Last content</av-step-panel>
      </av-step-panels>
    </av-stepper>
    <av-stepper inputId="vertical" [value]="1">
      <av-step-item [value]="1"
        ><av-step>One</av-step><av-step-panel>One content</av-step-panel></av-step-item
      >
      <av-step-item [value]="2"
        ><av-step>Two</av-step><av-step-panel>Two content</av-step-panel></av-step-item
      >
    </av-stepper>`,
})
class Host {
  readonly value = signal<AvStepValue | null>(0);
  readonly linear = signal(false);
  readonly disabled = signal(false);
}

describe('AvStepper', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const headers = Array.from(root.querySelectorAll<HTMLButtonElement>('av-step-list button'));
    return { fixture, root, headers, host: fixture.componentInstance };
  }

  it('connects tabs to panels and distinguishes numeric and string keys', async () => {
    const { fixture, root, headers, host } = await setup();
    expect(headers[0].getAttribute('aria-selected')).toBe('true');
    const panel = root.querySelector<HTMLElement>('#' + headers[0].getAttribute('aria-controls'))!;
    expect(panel.hidden).toBe(false);
    expect(panel.getAttribute('aria-labelledby')).toBe(headers[0].id);
    headers[1].click();
    await fixture.whenStable();
    expect(host.value()).toBe('0');
    expect(panel.hidden).toBe(true);
    expect(headers[1].getAttribute('aria-selected')).toBe('true');
  });

  it('locks linear headers but allows validated callbacks and preserves drafts', async () => {
    const { fixture, root, headers, host } = await setup();
    host.linear.set(true);
    await fixture.whenStable();
    expect(headers[1].disabled).toBe(true);
    expect(root.querySelector('[aria-label="Second draft"]')).toBeNull();
    headers[1].click();
    expect(host.value()).toBe(0);
    const draft = root.querySelector<HTMLInputElement>('input')!;
    draft.value = 'Keep my draft';
    root.querySelector<HTMLButtonElement>('.next')!.focus();
    root.querySelector<HTMLButtonElement>('.next')!.click();
    await fixture.whenStable();
    expect(host.value()).toBe('0');
    expect(root.querySelector('[aria-label="Second draft"]')).not.toBeNull();
    expect(root.ownerDocument.activeElement).toBe(headers[1]);
    root.querySelector<HTMLButtonElement>('.back')!.click();
    await fixture.whenStable();
    expect(host.value()).toBe(0);
    expect(root.querySelector('input')).toBe(draft);
    expect(draft.value).toBe('Keep my draft');
  });

  it('rejects disabled destinations and disables callbacks globally while allowing external writes', async () => {
    const { fixture, root, host, headers } = await setup();
    root.querySelector<HTMLButtonElement>('.blocked')!.click();
    expect(host.value()).toBe(0);
    host.disabled.set(true);
    await fixture.whenStable();
    expect(headers.every((header) => header.disabled)).toBe(true);
    root.querySelector<HTMLButtonElement>('.next')!.click();
    expect(host.value()).toBe(0);
    host.value.set(3);
    await fixture.whenStable();
    expect(headers[3].getAttribute('aria-selected')).toBe('true');
  });

  it('moves keyboard focus without selecting, wrapping and skipping disabled steps', async () => {
    const { headers, host } = await setup();
    headers[1].focus();
    headers[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(headers[3]);
    headers[3].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(headers[0]);
    headers[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    expect(document.activeElement).toBe(headers[3]);
    headers[3].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
    expect(document.activeElement).toBe(headers[0]);
    expect(host.value()).toBe(0);
  });

  it('inherits vertical item values and supports vertical keyboard navigation', async () => {
    const { fixture, root } = await setup();
    const headers = root.querySelectorAll<HTMLButtonElement>('av-step-item av-step button');
    expect(headers[0].getAttribute('aria-expanded')).toBe('true');
    headers[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(headers[1]);
    headers[1].click();
    await fixture.whenStable();
    expect(headers[1].getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelector<HTMLElement>('#vertical-n-1-panel')!.hidden).toBe(true);
    expect(root.querySelector<HTMLElement>('#vertical-n-2-panel')!.hidden).toBe(false);
  });
});
