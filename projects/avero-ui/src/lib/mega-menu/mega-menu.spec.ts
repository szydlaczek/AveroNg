import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AvMegaMenu, AvMegaMenuItem } from './mega-menu';

@Component({
  imports: [AvMegaMenu],
  template: `<av-mega-menu [model]="model">
    <ng-template #start>Brand</ng-template><ng-template #end>Account</ng-template>
    <ng-template #item let-item let-root="root"
      ><em>{{ item.label }}:{{ root }}</em></ng-template
    >
    <ng-template #submenuheader let-item
      ><strong>{{ item.label }}</strong></ng-template
    >
  </av-mega-menu>`,
})
class TemplateHost {
  model: AvMegaMenuItem[] = [
    { label: 'Tools', items: [[{ label: 'Create', items: [{ label: 'New' }] }]] },
  ];
}

describe('AvMegaMenu', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));
  afterEach(() => vi.unstubAllGlobals());
  const model: AvMegaMenuItem[] = [
    { label: 'Home' },
    { label: 'Disabled', disabled: true },
    { label: 'Hidden', visible: false },
    {
      label: 'Workspace',
      items: [
        [
          {
            label: 'Projects',
            items: [
              { label: 'New' },
              { label: 'Unavailable', disabled: true },
              { separator: true },
              { label: 'Recent' },
            ],
          },
          { label: 'Team', items: [{ label: 'Members' }] },
        ],
        [
          { label: 'Hidden group', visible: false, items: [{ label: 'Invisible' }] },
          { label: 'Reports', items: [{ label: 'Analytics' }, { label: 'Exports' }] },
        ],
      ],
    },
  ];
  async function setup(items = model, orientation = 'horizontal') {
    const fixture = TestBed.createComponent(AvMegaMenu);
    fixture.componentRef.setInput('model', items);
    fixture.componentRef.setInput('orientation', orientation);
    await fixture.whenStable();
    return fixture;
  }
  function item(root: HTMLElement, label: string): HTMLElement {
    return root.querySelector(`[role="menuitem"][aria-label="${label}"]`)!;
  }
  function key(target: HTMLElement, key: string) {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
  }
  it('renders labeled columns and groups and skips hidden content', async () => {
    const fixture = await setup();
    fixture.componentRef.setInput('ariaLabelledBy', 'heading');
    await fixture.whenStable();
    const root = fixture.nativeElement;
    expect(root.querySelector('[role="menubar"]').getAttribute('aria-labelledby')).toBe('heading');
    expect(item(root, 'Hidden')).toBeNull();
    expect(root.querySelectorAll('[role="menuitem"][tabindex="0"]').length).toBe(1);
    item(root, 'Workspace').click();
    await fixture.whenStable();
    expect(root.querySelectorAll('.column').length).toBe(2);
    expect(root.querySelectorAll('[role="group"]').length).toBe(3);
    expect(item(root, 'Invisible')).toBeNull();
    expect(root.querySelector('[role="menu"]').getAttribute('aria-labelledby')).toBe(
      item(root, 'Workspace').id,
    );
    expect(document.activeElement).toBe(item(root, 'New'));
  });
  it('moves between roots, actions and groups and restores focus on Escape', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement;
    const home = item(root, 'Home'),
      workspace = item(root, 'Workspace');
    home.focus();
    key(home, 'ArrowRight');
    expect(document.activeElement).toBe(workspace);
    key(workspace, 'ArrowRight');
    expect(document.activeElement).toBe(home);
    key(home, 'End');
    key(workspace, 'ArrowDown');
    await fixture.whenStable();
    key(item(root, 'New'), 'ArrowDown');
    expect(document.activeElement).toBe(item(root, 'Recent'));
    key(item(root, 'Recent'), 'ArrowRight');
    expect(document.activeElement).toBe(item(root, 'Members'));
    key(item(root, 'Members'), 'ArrowRight');
    expect(document.activeElement).toBe(item(root, 'Analytics'));
    key(item(root, 'Analytics'), 'ArrowLeft');
    expect(document.activeElement).toBe(item(root, 'Members'));
    key(item(root, 'Members'), 'End');
    expect(document.activeElement).toBe(item(root, 'Exports'));
    key(item(root, 'Exports'), 'n');
    expect(document.activeElement).toBe(item(root, 'New'));
    key(item(root, 'New'), 'Escape');
    await fixture.whenStable();
    expect(document.activeElement).toBe(workspace);
    expect(root.querySelector('[role="menu"]')).toBeNull();
  });
  it('opens the last action with Up and exits on Tab', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement;
    key(item(root, 'Workspace'), 'ArrowUp');
    await fixture.whenStable();
    expect(document.activeElement).toBe(item(root, 'Exports'));
    expect(key(item(root, 'Exports'), 'Tab').defaultPrevented).toBe(false);
    await fixture.whenStable();
    expect(document.activeElement).toBe(item(root, 'Workspace'));
    expect(root.querySelector('[role="menu"]')).toBeNull();
  });
  it('supports vertical roots with Down/Up and opens a panel with Right', async () => {
    const fixture = await setup(model, 'vertical');
    const root = fixture.nativeElement;
    expect(root.querySelector('[role="menubar"]').getAttribute('aria-orientation')).toBe(
      'vertical',
    );
    item(root, 'Home').focus();
    key(item(root, 'Home'), 'ArrowDown');
    expect(document.activeElement).toBe(item(root, 'Workspace'));
    key(item(root, 'Workspace'), 'ArrowRight');
    await fixture.whenStable();
    expect(document.activeElement).toBe(item(root, 'New'));
    key(item(root, 'New'), 'ArrowLeft');
    await fixture.whenStable();
    expect(document.activeElement).toBe(item(root, 'Workspace'));
  });
  it('activates once, emits selection and blocks disabled actions and groups', async () => {
    const command = vi.fn();
    const fixture = await setup([
      {
        label: 'Tools',
        items: [
          [
            {
              label: 'Actions',
              items: [
                { label: 'Run', command },
                { label: 'Blocked', disabled: true, url: '/blocked', command },
              ],
            },
          ],
          [
            {
              label: 'Disabled group',
              disabled: true,
              items: [{ label: 'Blocked by group', command, routerLink: '/blocked' }],
            },
          ],
        ],
      },
    ]);
    const root = fixture.nativeElement;
    const output = vi.fn();
    fixture.componentInstance.onItemClick.subscribe(output);
    item(root, 'Tools').click();
    await fixture.whenStable();
    item(root, 'Blocked').click();
    item(root, 'Blocked by group').click();
    expect(item(root, 'Blocked').hasAttribute('href')).toBe(false);
    expect(item(root, 'Blocked by group').hasAttribute('href')).toBe(false);
    expect(command).not.toHaveBeenCalled();
    key(item(root, 'Run'), ' ');
    await fixture.whenStable();
    expect(command).toHaveBeenCalledTimes(1);
    expect(output).toHaveBeenCalledTimes(1);
    expect(root.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(item(root, 'Tools'));
  });
  it('preserves router URLs and external links in roots and panels', async () => {
    const fixture = await setup([
      { label: 'Root link', routerLink: '/menu' },
      {
        label: 'Links',
        items: [
          [
            {
              label: 'Docs',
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
          ],
        ],
      },
    ]);
    const root = fixture.nativeElement;
    expect(item(root, 'Root link').getAttribute('href')).toBe('/menu');
    item(root, 'Links').click();
    await fixture.whenStable();
    expect(item(root, 'Router').getAttribute('href')).toBe('/menubar?q=test#basic');
    expect(item(root, 'External').getAttribute('href')).toBe('https://angular.dev');
    expect(item(root, 'External').getAttribute('rel')).toBe('noopener noreferrer');
  });
  it('dismisses on outside interactions and recovers focus after model replacement', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement;
    for (const type of ['pointerdown', 'focusin']) {
      item(root, 'Workspace').click();
      await fixture.whenStable();
      document.body.dispatchEvent(new Event(type, { bubbles: true }));
      await fixture.whenStable();
      expect(root.querySelector('[role="menu"]')).toBeNull();
    }
    item(root, 'Workspace').click();
    await fixture.whenStable();
    fixture.componentRef.setInput('model', [{ label: 'Replacement' }]);
    await fixture.whenStable();
    expect(root.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(item(root, 'Replacement'));
    fixture.destroy();
    expect(() => document.body.dispatchEvent(new Event('pointerdown'))).not.toThrow();
  });
  it('renders projected templates and root context', async () => {
    const fixture = TestBed.createComponent(TemplateHost);
    await fixture.whenStable();
    const root = fixture.nativeElement;
    expect(root.textContent).toContain('Brand');
    expect(root.textContent).toContain('Account');
    expect(root.querySelector('em').textContent).toBe('Tools:true');
    item(root, 'Tools').click();
    await fixture.whenStable();
    expect(root.querySelector('.group-heading strong').textContent).toBe('Create');
    expect(item(root, 'New').textContent).toContain('New:false');
  });
  it('opens mobile navigation and closes on selection with focus on the toggle', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const fixture = await setup();
    const root = fixture.nativeElement;
    const toggle = root.querySelector('.toggle');
    toggle.click();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(item(root, 'Home'));
    key(item(root, 'Home'), 'ArrowDown');
    key(item(root, 'Workspace'), 'ArrowRight');
    await fixture.whenStable();
    item(root, 'New').click();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });
  it('allows Escape and Tab when a panel has no enabled actions', async () => {
    const fixture = await setup([
      {
        label: 'Tools',
        items: [[{ label: 'Empty', items: [{ label: 'Blocked', disabled: true }] }]],
      },
    ]);
    const root = fixture.nativeElement;
    item(root, 'Tools').click();
    await fixture.whenStable();
    const panel = root.querySelector('[role="menu"]');
    expect(document.activeElement).toBe(panel);
    key(panel, 'Escape');
    await fixture.whenStable();
    expect(document.activeElement).toBe(item(root, 'Tools'));
    expect(root.querySelector('[role="menu"]')).toBeNull();
  });
});
