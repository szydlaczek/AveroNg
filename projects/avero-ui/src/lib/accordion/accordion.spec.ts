import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  AvAccordion,
  AvAccordionPanel,
  AvAccordionHeader,
  AvAccordionContent,
  AvAccordionLazy,
  AvAccordionValue,
  AvAccordionEvent,
  AvAccordionKey,
} from './accordion';

let creations = 0;
@Component({ selector: 'test-editor', template: '<input aria-label="Draft" />' })
class Editor {
  constructor() {
    creations++;
  }
}
@Component({
  imports: [
    AvAccordion,
    AvAccordionPanel,
    AvAccordionHeader,
    AvAccordionContent,
    AvAccordionLazy,
    Editor,
  ],
  template: `<av-accordion
    inputId="test"
    [(value)]="value"
    [multiple]="multiple()"
    [disabled]="disabled()"
    [headingLevel]="4"
    (onOpen)="opens.push($event)"
    (onClose)="closes.push($event)"
  >
    @for (item of items(); track item.key) {
      <av-accordion-panel [value]="item.key" [disabled]="item.disabled">
        <av-accordion-header
          ><span>{{ item.label }}</span></av-accordion-header
        >
        <av-accordion-content
          ><p>{{ item.label }} content</p>
          <button>Content action</button></av-accordion-content
        >
      </av-accordion-panel>
    }
    <av-accordion-panel value="lazy"
      ><av-accordion-header>Lazy</av-accordion-header>
      <av-accordion-content
        ><ng-template avAccordionLazy><test-editor /></ng-template
      ></av-accordion-content>
    </av-accordion-panel>
  </av-accordion>`,
})
class Host {
  readonly value = signal<AvAccordionValue>(null);
  readonly multiple = signal(false);
  readonly disabled = signal(false);
  readonly items = signal<{ key: AvAccordionKey; label: string; disabled?: boolean }[]>([
    { key: 'a', label: 'Alpha' },
    { key: 'locked', label: 'Locked', disabled: true },
    { key: 'b', label: 'Beta' },
  ]);
  readonly opens: AvAccordionEvent[] = [];
  readonly closes: AvAccordionEvent[] = [];
}
@Component({
  imports: [AvAccordion, AvAccordionPanel, AvAccordionHeader, AvAccordionContent],
  template: `<av-accordion inputId="outer" value="a">
    <av-accordion-panel value="a"
      ><av-accordion-header>Outer A</av-accordion-header
      ><av-accordion-content>
        <av-accordion inputId="inner">
          <av-accordion-panel value="a"
            ><av-accordion-header>Inner A</av-accordion-header
            ><av-accordion-content>Inner content</av-accordion-content></av-accordion-panel
          >
          <av-accordion-panel value="b"
            ><av-accordion-header>Inner B</av-accordion-header
            ><av-accordion-content>Inner B content</av-accordion-content></av-accordion-panel
          >
        </av-accordion>
      </av-accordion-content></av-accordion-panel
    >
    <av-accordion-panel value="b"
      ><av-accordion-header>Outer B</av-accordion-header
      ><av-accordion-content>Outer B content</av-accordion-content></av-accordion-panel
    >
  </av-accordion>`,
})
class NestedHost {}

describe('AvAccordion', () => {
  beforeEach(() => {
    creations = 0;
  });
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const header = (label: string) =>
      Array.from(root.querySelectorAll<HTMLButtonElement>('av-accordion-header button')).find(
        (button) => button.textContent?.trim() === label,
      )!;
    const content = (label: string) =>
      root.querySelector<HTMLElement>(`[id="${header(label).getAttribute('aria-controls')}"]`)!;
    const click = async (label: string) => {
      header(label).click();
      await fixture.whenStable();
    };
    return { fixture, root, header, content, click, host: fixture.componentInstance };
  }
  it('links headings, buttons and regions and toggles a single panel with user events', async () => {
    const { host, root, header, content, click } = await setup();
    expect(root.querySelector('[role="heading"]')!.getAttribute('aria-level')).toBe('4');
    expect(header('Alpha').type).toBe('button');
    expect(content('Alpha').getAttribute('aria-labelledby')).toBe(header('Alpha').id);
    expect(content('Alpha').hidden).toBe(true);
    await click('Alpha');
    expect(host.value()).toBe('a');
    expect(header('Alpha').getAttribute('aria-expanded')).toBe('true');
    expect(content('Alpha').hidden).toBe(false);
    expect(host.opens[0].value).toBe('a');
    expect(host.opens[0].originalEvent).toBeInstanceOf(Event);
    await click('Beta');
    expect(content('Alpha').hidden).toBe(true);
    expect(content('Beta').hidden).toBe(false);
    expect(host.closes.map((event) => event.value)).toEqual(['a']);
    await click('Beta');
    expect(host.value()).toBeNull();
    expect(host.closes.map((event) => event.value)).toEqual(['a', 'b']);
  });
  it('keeps multiple panels open and normalizes mode changes without emitting interaction events', async () => {
    const { fixture, host, content, click } = await setup();
    host.multiple.set(true);
    await fixture.whenStable();
    await click('Alpha');
    await click('Beta');
    expect(host.value()).toEqual(['a', 'b']);
    expect(content('Alpha').hidden).toBe(false);
    expect(content('Beta').hidden).toBe(false);
    await click('Alpha');
    expect(host.value()).toEqual(['b']);
    host.value.set(['a', 'b']);
    host.multiple.set(false);
    await fixture.whenStable();
    expect(content('Alpha').hidden).toBe(false);
    expect(content('Beta').hidden).toBe(true);
    expect(host.opens).toHaveLength(2);
    expect(host.closes).toHaveLength(1);
    host.value.set(null);
    await fixture.whenStable();
    expect(content('Alpha').hidden).toBe(true);
    expect(host.closes).toHaveLength(1);
  });
  it('blocks disabled headers but permits controlled state changes', async () => {
    const { fixture, host, header, click, content } = await setup();
    expect(header('Locked').disabled).toBe(true);
    await click('Locked');
    expect(host.value()).toBeNull();
    host.disabled.set(true);
    await fixture.whenStable();
    expect(header('Alpha').disabled).toBe(true);
    await click('Alpha');
    expect(host.opens).toHaveLength(0);
    host.value.set('a');
    await fixture.whenStable();
    expect(content('Alpha').hidden).toBe(false);
    expect(host.opens).toHaveLength(0);
  });
  it('wraps arrow navigation, skips disabled panels and leaves content keys alone', async () => {
    const { fixture, header, content, click, host } = await setup();
    const key = async (label: string, key: string) => {
      header(label).focus();
      header(label).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      await fixture.whenStable();
    };
    await key('Alpha', 'ArrowDown');
    expect(document.activeElement).toBe(header('Beta'));
    await key('Beta', 'ArrowUp');
    expect(document.activeElement).toBe(header('Alpha'));
    await key('Alpha', 'ArrowUp');
    expect(document.activeElement).toBe(header('Lazy'));
    await key('Lazy', 'ArrowDown');
    expect(document.activeElement).toBe(header('Alpha'));
    await key('Alpha', 'End');
    expect(document.activeElement).toBe(header('Lazy'));
    await key('Lazy', 'Home');
    expect(document.activeElement).toBe(header('Alpha'));
    expect(host.value()).toBeNull();
    await click('Alpha');
    const action = content('Alpha').querySelector<HTMLButtonElement>('button')!;
    action.focus();
    action.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement).toBe(action);
  });
  it('creates lazy content on first open and preserves its state and DOM identity after closing', async () => {
    const { fixture, root, host, content, click } = await setup();
    expect(creations).toBe(0);
    expect(root.querySelector('test-editor')).toBeNull();
    await click('Lazy');
    expect(creations).toBe(1);
    const input = root.querySelector<HTMLInputElement>('input')!;
    input.value = 'Draft in progress';
    await click('Lazy');
    expect(content('Lazy').hidden).toBe(true);
    await click('Lazy');
    expect(root.querySelector('input')).toBe(input);
    expect(input.value).toBe('Draft in progress');
    expect(creations).toBe(1);
    host.value.set(null);
    await fixture.whenStable();
    expect(content('Lazy').hidden).toBe(true);
  });
  it('handles dynamic panels, numeric zero and string zero without ID or state collisions', async () => {
    const { fixture, host, root, click, content, header } = await setup();
    host.items.set([
      { key: 0, label: 'Number' },
      { key: '0', label: 'String' },
    ]);
    await fixture.whenStable();
    expect(header('Number').id).not.toBe(header('String').id);
    await click('Number');
    expect(host.value()).toBe(0);
    expect(content('String').hidden).toBe(true);
    await click('String');
    expect(host.value()).toBe('0');
    expect(content('Number').hidden).toBe(true);
    host.items.set([]);
    await fixture.whenStable();
    expect(root.querySelectorAll('av-accordion-header')).toHaveLength(1);
    host.items.set([{ key: '0', label: 'Restored' }]);
    await fixture.whenStable();
    expect(content('Restored').hidden).toBe(false);
    expect(host.opens).toHaveLength(2);
  });
  it('isolates nested accordions for selection and keyboard navigation', async () => {
    const fixture = TestBed.createComponent(NestedHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const header = (id: string) => root.querySelector<HTMLButtonElement>(`[id="${id}-header"]`)!;
    header('inner-s-a').click();
    await fixture.whenStable();
    expect(header('outer-s-a').getAttribute('aria-expanded')).toBe('true');
    expect(header('inner-s-a').getAttribute('aria-expanded')).toBe('true');
    header('outer-s-a').focus();
    header('outer-s-a').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    );
    expect(document.activeElement).toBe(header('outer-s-b'));
    header('inner-s-a').focus();
    header('inner-s-a').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }),
    );
    expect(document.activeElement).toBe(header('inner-s-b'));
  });
});
