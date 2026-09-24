import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvFieldset, AvFieldsetHeader } from './fieldset';

@Component({
  imports: [AvFieldset, AvFieldsetHeader],
  template: `<av-fieldset
      inputId="test"
      legend="Details"
      [(collapsed)]="collapsed"
      [toggleable]="toggleable()"
      [disabled]="disabled()"
      (onBeforeToggle)="events.push('before:' + collapsed())"
      (onAfterToggle)="events.push('after:' + collapsed())"
    >
      <input aria-label="Draft" />
    </av-fieldset>
    <av-fieldset inputId="custom" legend="Fallback" toggleable toggleAriaLabel="Team details">
      <ng-template avFieldsetHeader><span>Custom header</span></ng-template
      ><ng-template #header>Reference header</ng-template>Team content
    </av-fieldset>
    <av-fieldset inputId="reference"
      ><ng-template #header>Reference only</ng-template>Content</av-fieldset
    >`,
})
class Host {
  readonly collapsed = signal(false);
  readonly toggleable = signal(true);
  readonly disabled = signal(false);
  readonly events: string[] = [];
}
describe('AvFieldset', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    return {
      fixture,
      root,
      host: fixture.componentInstance,
      button: root.querySelector<HTMLButtonElement>('#test-toggle')!,
      content: root.querySelector<HTMLElement>('#test-content')!,
    };
  }
  it('links a native legend toggle to preserved content and emits events around state changes', async () => {
    const { fixture, root, button, content, host } = await setup();
    expect(root.querySelector('fieldset > legend')).not.toBeNull();
    expect(button.type).toBe('button');
    expect(button.getAttribute('aria-controls')).toBe(content.id);
    expect(content.getAttribute('aria-labelledby')).toBe(button.id);
    const input = content.querySelector('input')!;
    input.value = 'Draft in progress';
    button.click();
    await fixture.whenStable();
    expect(host.collapsed()).toBe(true);
    expect(content.hidden).toBe(true);
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(host.events).toEqual(['before:false', 'after:true']);
    button.click();
    await fixture.whenStable();
    expect(content.hidden).toBe(false);
    expect(content.querySelector('input')).toBe(input);
    expect(input.value).toBe('Draft in progress');
  });
  it('locks only the toggle and supports external state and toggleable changes', async () => {
    const { fixture, button, content, host, root } = await setup();
    host.disabled.set(true);
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
    expect(content.querySelector('input')!.disabled).toBe(false);
    button.click();
    expect(host.events).toHaveLength(0);
    host.collapsed.set(true);
    await fixture.whenStable();
    expect(content.hidden).toBe(true);
    expect(host.events).toHaveLength(0);
    host.toggleable.set(false);
    await fixture.whenStable();
    expect(content.hidden).toBe(false);
    expect(root.querySelector('#test-toggle')).toBeNull();
    expect(content.getAttribute('aria-labelledby')).toBe('test-legend');
  });
  it('renders custom headers with directive precedence and an accessible toggle name', async () => {
    const { root } = await setup();
    const button = root.querySelector('#custom-toggle')!;
    expect(button.textContent).toContain('Custom header');
    expect(button.textContent).not.toContain('Reference header');
    expect(button.getAttribute('aria-label')).toBe('Team details');
    expect(root.querySelector('#reference-legend')!.textContent).toContain('Reference only');
  });
});
