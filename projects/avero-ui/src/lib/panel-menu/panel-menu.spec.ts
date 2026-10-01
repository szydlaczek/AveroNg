import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AvPanelMenu, AvPanelMenuItem } from './panel-menu';

@Component({
  imports: [AvPanelMenu],
  template: `<av-panel-menu [(model)]="items" [multiple]="true">
    <ng-template #item let-item let-root="root" let-expanded="expanded"
      ><em>{{ item.label }}:{{ root }}:{{ expanded }}</em></ng-template
    >
  </av-panel-menu>`,
})
class ControlledHost {
  items = signal<readonly AvPanelMenuItem[]>([
    { label: 'Files', items: [{ label: 'New' }] },
    { label: 'Cloud', items: [{ label: 'Sync' }] },
  ]);
}

describe('AvPanelMenu', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));
  const model: AvPanelMenuItem[] = [
    {
      label: 'Files',
      items: [
        { label: 'Documents', items: [{ label: 'Projects' }, { label: 'Invoices' }] },
        { label: 'Blocked', disabled: true },
        { separator: true },
        { label: 'Hidden', visible: false },
        { label: 'Images' },
      ],
    },
    { label: 'Disabled root', disabled: true, items: [{ label: 'Unavailable' }] },
    { label: 'Cloud', items: [{ label: 'Upload' }] },
  ];
  async function setup(items = model, multiple = false) {
    const fixture = TestBed.createComponent(AvPanelMenu);
    fixture.componentRef.setInput('model', items);
    fixture.componentRef.setInput('multiple', multiple);
    await fixture.whenStable();
    return fixture;
  }
  function action(root: HTMLElement, label: string): HTMLElement {
    return root.querySelector(`.action[aria-label="${label}"]`)!;
  }
  function tree(root: HTMLElement, label: string): HTMLElement {
    return root.querySelector(`[role="treeitem"][aria-label="${label}"]`)!;
  }
  function key(target: HTMLElement, key: string) {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
  }
  it('links headers to regions and builds nested tree semantics', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement;
    const files = action(root, 'Files');
    expect(root.querySelectorAll('[tabindex="0"]').length).toBe(1);
    expect(files.getAttribute('aria-expanded')).toBe('false');
    files.click();
    await fixture.whenStable();
    const region = root.querySelector('#' + files.getAttribute('aria-controls'));
    expect(region.hidden).toBe(false);
    expect(region.getAttribute('aria-labelledby')).toBe(files.id);
    expect(region.querySelector('[role="tree"]').getAttribute('aria-label')).toBe('Files');
    expect(tree(root, 'Hidden')).toBeNull();
    action(root, 'Documents').click();
    await fixture.whenStable();
    expect(tree(root, 'Documents').getAttribute('aria-expanded')).toBe('true');
    expect(tree(root, 'Projects').getAttribute('aria-level')).toBe('2');
    expect(tree(root, 'Documents').querySelector('[role="group"]')).not.toBeNull();
  });
  it('closes siblings in single mode and retains them in multiple mode', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement;
    const expand = vi.fn(),
      collapse = vi.fn();
    fixture.componentInstance.onExpand.subscribe(expand);
    fixture.componentInstance.onCollapse.subscribe(collapse);
    action(root, 'Files').click();
    await fixture.whenStable();
    action(root, 'Cloud').click();
    await fixture.whenStable();
    expect(action(root, 'Files').getAttribute('aria-expanded')).toBe('false');
    expect(expand).toHaveBeenCalledTimes(2);
    expect(collapse).toHaveBeenCalledTimes(1);
    fixture.componentRef.setInput('multiple', true);
    await fixture.whenStable();
    action(root, 'Files').click();
    await fixture.whenStable();
    expect(action(root, 'Cloud').getAttribute('aria-expanded')).toBe('true');
    expect(action(root, 'Files').getAttribute('aria-expanded')).toBe('true');
  });
  it('traverses visible nodes, skips disabled entries and expands with arrows', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement;
    const files = action(root, 'Files'),
      cloud = action(root, 'Cloud');
    files.focus();
    key(files, 'ArrowDown');
    expect(document.activeElement).toBe(cloud);
    key(cloud, 'Home');
    expect(document.activeElement).toBe(files);
    key(files, 'ArrowRight');
    await fixture.whenStable();
    key(files, 'ArrowDown');
    expect(document.activeElement).toBe(tree(root, 'Documents'));
    key(tree(root, 'Documents'), 'ArrowRight');
    await fixture.whenStable();
    key(tree(root, 'Documents'), 'ArrowRight');
    expect(document.activeElement).toBe(tree(root, 'Projects'));
    key(tree(root, 'Projects'), 'ArrowLeft');
    expect(document.activeElement).toBe(tree(root, 'Documents'));
    key(tree(root, 'Documents'), 'ArrowLeft');
    await fixture.whenStable();
    expect(tree(root, 'Projects')).toBeNull();
    key(tree(root, 'Documents'), 'ArrowDown');
    expect(document.activeElement).toBe(tree(root, 'Images'));
    key(tree(root, 'Images'), 'ArrowDown');
    expect(document.activeElement).toBe(cloud);
    key(cloud, 'ArrowUp');
    expect(document.activeElement).toBe(tree(root, 'Images'));
    key(tree(root, 'Images'), 'd');
    expect(document.activeElement).toBe(tree(root, 'Documents'));
    expect(key(tree(root, 'Documents'), 'Tab').defaultPrevented).toBe(false);
  });
  it('runs commands once per activation and blocks disabled actions and branches', async () => {
    const command = vi.fn();
    const fixture = await setup([
      {
        label: 'Tools',
        expanded: true,
        items: [
          { label: 'Run', command },
          { label: 'Blocked', disabled: true, url: '/blocked', command },
          {
            label: 'Disabled branch',
            disabled: true,
            expanded: true,
            items: [{ label: 'Inaccessible', command }],
          },
        ],
      },
    ]);
    const root = fixture.nativeElement;
    const output = vi.fn();
    fixture.componentInstance.onItemClick.subscribe(output);
    tree(root, 'Run').focus();
    key(tree(root, 'Run'), 'Enter');
    key(tree(root, 'Run'), ' ');
    action(root, 'Blocked').click();
    action(root, 'Disabled branch').click();
    expect(command).toHaveBeenCalledTimes(2);
    expect(output).toHaveBeenCalledTimes(2);
    expect(action(root, 'Blocked').hasAttribute('href')).toBe(false);
    expect(action(root, 'Inaccessible')).toBeNull();
  });
  it('preserves router URLs, fragments and external targets', async () => {
    const fixture = await setup([
      { label: 'Root link', routerLink: '/menu' },
      {
        label: 'Links',
        expanded: true,
        items: [
          {
            label: 'Router',
            routerLink: '/menubar',
            queryParams: { q: 'test' },
            fragment: 'basic',
          },
          { label: 'External', url: 'https://angular.dev', target: '_blank' },
        ],
      },
    ]);
    const root = fixture.nativeElement;
    expect(action(root, 'Root link').getAttribute('href')).toBe('/menu');
    expect(action(root, 'Router').getAttribute('href')).toBe('/menubar?q=test#basic');
    expect(action(root, 'External').getAttribute('href')).toBe('https://angular.dev');
    expect(action(root, 'External').getAttribute('rel')).toBe('noopener noreferrer');
  });
  it('supports controlled expansion and emits immutable model updates with template context', async () => {
    const fixture = TestBed.createComponent(ControlledHost);
    await fixture.whenStable();
    const host = fixture.componentInstance,
      root = fixture.nativeElement;
    const original = host.items();
    action(root, 'Files').click();
    await fixture.whenStable();
    expect(host.items()[0].expanded).toBe(true);
    expect(original[0].expanded).toBeUndefined();
    expect(action(root, 'Files').textContent).toContain('Files:true:true');
    expect(action(root, 'New').textContent).toContain('New:false:false');
    host.items.update((items) => items.map((item) => ({ ...item, expanded: true })));
    await fixture.whenStable();
    expect(root.querySelectorAll('[role="tree"]').length).toBe(2);
    host.items.update((items) => items.map((item) => ({ ...item, expanded: false })));
    await fixture.whenStable();
    expect(root.querySelectorAll('[role="tree"]').length).toBe(0);
  });
  it('restores focus to the ancestor on programmatic collapse and replacement', async () => {
    const fixture = await setup([{ ...model[0], expanded: true }]);
    const root = fixture.nativeElement;
    tree(root, 'Images').focus();
    fixture.componentRef.setInput('model', [{ ...model[0], expanded: false }]);
    await fixture.whenStable();
    expect(document.activeElement).toBe(action(root, 'Files'));
    action(root, 'Files').click();
    await fixture.whenStable();
    tree(root, 'Images').focus();
    fixture.componentRef.setInput('model', [{ label: 'Replacement' }]);
    await fixture.whenStable();
    expect(document.activeElement).toBe(action(root, 'Replacement'));
  });
  it('normalizes multiple expanded roots when single mode is enabled', async () => {
    const fixture = await setup(
      model.map((item) => ({ ...item, expanded: true })),
      true,
    );
    const root = fixture.nativeElement;
    expect(root.querySelectorAll('[role="tree"]').length).toBe(2);
    fixture.componentRef.setInput('multiple', false);
    await fixture.whenStable();
    expect(root.querySelectorAll('[role="tree"]').length).toBe(1);
    expect(action(root, 'Files').getAttribute('aria-expanded')).toBe('true');
  });
});
