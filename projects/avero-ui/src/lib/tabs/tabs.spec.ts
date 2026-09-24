import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvTabs, AvTabList, AvTab, AvTabPanels, AvTabPanel, AvTabValue } from './tabs';

const imports = [AvTabs, AvTabList, AvTab, AvTabPanels, AvTabPanel];
@Component({
  imports,
  template: `<av-tabs
    inputId="test"
    [(value)]="value"
    [disabled]="disabled()"
    [selectOnFocus]="automatic()"
    [lazy]="lazy()"
    scrollable
  >
    <av-tab-list ariaLabel="Example">
      @for (item of items(); track item.value) {
        <av-tab [value]="item.value" [disabled]="item.disabled">{{ item.label }}</av-tab>
      }
    </av-tab-list>
    <av-tab-panels>
      @for (item of items(); track item.value) {
        <av-tab-panel [value]="item.value"
          ><ng-template #content><input [attr.aria-label]="item.label" /></ng-template
        ></av-tab-panel>
      }
    </av-tab-panels>
  </av-tabs>`,
})
class Host {
  readonly value = signal<AvTabValue | null>('a');
  readonly disabled = signal(false);
  readonly automatic = signal(false);
  readonly lazy = signal(true);
  readonly items = signal<{ value: AvTabValue; label: string; disabled?: boolean }[]>([
    { value: 'a', label: 'Alpha' },
    { value: 'locked', label: 'Locked', disabled: true },
    { value: 'b', label: 'Beta' },
  ]);
}
@Component({
  imports,
  template: `<av-tabs inputId="outer" value="a">
    <av-tab-list><av-tab value="a">Outer A</av-tab><av-tab value="b">Outer B</av-tab></av-tab-list>
    <av-tab-panels
      ><av-tab-panel value="a">
        <av-tabs inputId="inner" value="a"
          ><av-tab-list
            ><av-tab value="a">Inner A</av-tab><av-tab value="b">Inner B</av-tab></av-tab-list
          >
          <av-tab-panels
            ><av-tab-panel value="a">A</av-tab-panel
            ><av-tab-panel value="b">B</av-tab-panel></av-tab-panels
          >
        </av-tabs> </av-tab-panel
      ><av-tab-panel value="b">B</av-tab-panel></av-tab-panels
    >
  </av-tabs>`,
})
class NestedHost {}

describe('AvTabs', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const tab = (label: string) =>
      Array.from(root.querySelectorAll<HTMLButtonElement>('[role="tab"]')).find(
        (el) => el.textContent?.trim() === label,
      )!;
    const panel = (label: string) =>
      root.querySelector<HTMLElement>(`[id="${tab(label).getAttribute('aria-controls')}"]`)!;
    const key = async (label: string, key: string) => {
      tab(label).focus();
      tab(label).dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
      await fixture.whenStable();
    };
    return { fixture, root, tab, panel, key, host: fixture.componentInstance };
  }

  it('links tabs to panels and synchronizes click and external selection', async () => {
    const { fixture, host, root, tab, panel } = await setup();
    expect(root.querySelector('[role="tablist"]')?.getAttribute('aria-label')).toBe('Example');
    expect(panel('Alpha').getAttribute('aria-labelledby')).toBe(tab('Alpha').id);
    expect(tab('Alpha').getAttribute('aria-selected')).toBe('true');
    expect(panel('Beta').hidden).toBe(true);
    tab('Beta').click();
    await fixture.whenStable();
    expect(host.value()).toBe('b');
    expect(panel('Alpha').hidden).toBe(true);
    expect(panel('Beta').hidden).toBe(false);
    host.value.set('a');
    await fixture.whenStable();
    expect(tab('Alpha').tabIndex).toBe(0);
    expect(tab('Beta').tabIndex).toBe(-1);
  });

  it('wraps keyboard focus, skips disabled tabs and optionally selects on focus', async () => {
    const { fixture, host, tab, key } = await setup();
    await key('Alpha', 'ArrowRight');
    expect(document.activeElement).toBe(tab('Beta'));
    expect(tab('Beta').tabIndex).toBe(0);
    expect(tab('Alpha').tabIndex).toBe(-1);
    expect(host.value()).toBe('a');
    await key('Beta', 'ArrowRight');
    expect(document.activeElement).toBe(tab('Alpha'));
    await key('Alpha', 'ArrowLeft');
    expect(document.activeElement).toBe(tab('Beta'));
    await key('Beta', 'Home');
    expect(document.activeElement).toBe(tab('Alpha'));
    await key('Alpha', 'End');
    expect(document.activeElement).toBe(tab('Beta'));
    host.automatic.set(true);
    await fixture.whenStable();
    await key('Beta', 'Home');
    expect(host.value()).toBe('a');
    await key('Alpha', 'ArrowRight');
    expect(host.value()).toBe('b');
  });

  it('blocks disabled user actions while permitting controlled selection', async () => {
    const { fixture, host, tab, panel } = await setup();
    tab('Locked').click();
    expect(host.value()).toBe('a');
    host.disabled.set(true);
    await fixture.whenStable();
    expect(tab('Beta').disabled).toBe(true);
    tab('Beta').click();
    expect(host.value()).toBe('a');
    host.value.set('b');
    await fixture.whenStable();
    expect(panel('Beta').hidden).toBe(false);
    expect(tab('Beta').tabIndex).toBe(-1);
  });

  it('defers lazy templates and preserves draft DOM when switching', async () => {
    const { fixture, tab, panel } = await setup();
    expect(panel('Beta').querySelector('input')).toBeNull();
    tab('Beta').click();
    await fixture.whenStable();
    const editor = panel('Beta').querySelector('input')!;
    editor.value = 'My draft';
    tab('Alpha').click();
    await fixture.whenStable();
    expect(panel('Beta').hidden).toBe(true);
    tab('Beta').click();
    await fixture.whenStable();
    expect(panel('Beta').querySelector('input')).toBe(editor);
    expect(editor.value).toBe('My draft');
  });

  it('renders inactive templates eagerly when lazy is off', async () => {
    const { fixture, host, panel } = await setup();
    host.lazy.set(false);
    await fixture.whenStable();
    expect(panel('Beta').querySelector('input')).not.toBeNull();
    expect(panel('Beta').hidden).toBe(true);
  });

  it('supports dynamic numeric and string values and a fallback tab stop', async () => {
    const { fixture, host, root, tab, panel } = await setup();
    host.items.set([
      { value: 0, label: 'Number' },
      { value: '0', label: 'String' },
    ]);
    await fixture.whenStable();
    expect(tab('Number').id).not.toBe(tab('String').id);
    expect(tab('Number').tabIndex).toBe(0);
    tab('Number').click();
    await fixture.whenStable();
    expect(host.value()).toBe(0);
    expect(panel('String').hidden).toBe(true);
    tab('String').focus();
    tab('String').click();
    await fixture.whenStable();
    expect(host.value()).toBe('0');
    host.items.set([{ value: 0, label: 'Number' }]);
    await fixture.whenStable();
    expect(tab('Number').tabIndex).toBe(0);
    host.items.set([]);
    await fixture.whenStable();
    expect(root.querySelectorAll('[role="tab"]')).toHaveLength(0);
  });

  it('scrolls the list using navigation controls', async () => {
    const { root } = await setup();
    const list = root.querySelector<HTMLElement>('[role="tablist"]')!;
    Object.defineProperty(list, 'clientWidth', { value: 400 });
    const calls: ScrollToOptions[] = [];
    list.scrollBy = ((options: ScrollToOptions) => calls.push(options)) as typeof list.scrollBy;
    root.querySelector<HTMLButtonElement>('[aria-label="Scroll tabs right"]')!.click();
    root.querySelector<HTMLButtonElement>('[aria-label="Scroll tabs left"]')!.click();
    expect(calls.map((call) => call.left)).toEqual([300, -300]);
  });

  it('isolates nested selection and keyboard navigation', async () => {
    const fixture = TestBed.createComponent(NestedHost);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const tab = (id: string) => root.querySelector<HTMLButtonElement>(`#${id}-tab`)!;
    tab('inner-s-b').click();
    await fixture.whenStable();
    expect(tab('inner-s-b').getAttribute('aria-selected')).toBe('true');
    expect(tab('outer-s-a').getAttribute('aria-selected')).toBe('true');
    tab('outer-s-a').focus();
    tab('outer-s-a').dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
    );
    expect(document.activeElement).toBe(tab('outer-s-b'));
  });
});
