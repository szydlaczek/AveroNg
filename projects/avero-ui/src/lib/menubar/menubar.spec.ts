import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AvMenubar, AvMenubarItem } from './menubar';

@Component({
  imports: [AvMenubar],
  template: `<av-menubar [model]="[{ label: 'Projects', items: [{ label: 'New' }] }]">
    <ng-template #start>Brand</ng-template>
    <ng-template #item let-item let-root="root"
      ><em>{{ item.label }}:{{ root }}</em></ng-template
    >
    <ng-template #end>Account</ng-template>
  </av-menubar>`,
})
class TemplateHost {}

describe('AvMenubar', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));
  afterEach(() => vi.unstubAllGlobals());
  const model: AvMenubarItem[] = [
    { label: 'Home' },
    { label: 'Disabled', disabled: true },
    { label: 'Hidden', visible: false },
    {
      label: 'Projects',
      items: [
        { label: 'New' },
        { separator: true },
        { label: 'Disabled child', disabled: true },
        { label: 'Recent', items: [{ label: 'Website' }, { label: 'Design' }] },
      ],
    },
  ];
  async function setup(items = model) {
    const fixture = TestBed.createComponent(AvMenubar);
    fixture.componentRef.setInput('model', items);
    await fixture.whenStable();
    return fixture;
  }
  function key(element: HTMLElement, key: string) {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    element.dispatchEvent(event);
    return event;
  }
  function item(root: HTMLElement, label: string): HTMLElement {
    return root.querySelector(`[role="menuitem"][aria-label="${label}"]`)!;
  }
  it('renders accessible roots and skips disabled and hidden items with wrapping and typeahead', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement;
    const home = item(root, 'Home'),
      projects = item(root, 'Projects');
    expect(item(root, 'Hidden')).toBeNull();
    expect(root.querySelectorAll('[role="menuitem"][tabindex="0"]').length).toBe(1);
    expect(root.querySelector('[role="menubar"]').getAttribute('aria-label')).toBe(
      'Main navigation',
    );
    home.focus();
    key(home, 'ArrowRight');
    expect(document.activeElement).toBe(projects);
    key(projects, 'ArrowRight');
    expect(document.activeElement).toBe(home);
    key(home, 'End');
    expect(document.activeElement).toBe(projects);
    key(projects, 'Home');
    key(home, 'p');
    expect(document.activeElement).toBe(projects);
  });
  it('opens nested menus, skips disabled children and returns focus one level on Escape', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement;
    const projects = item(root, 'Projects');
    projects.focus();
    key(projects, 'ArrowDown');
    await fixture.whenStable();
    expect(document.activeElement).toBe(item(root, 'New'));
    expect(projects.getAttribute('aria-expanded')).toBe('true');
    expect(root.querySelector('[role="menu"]').getAttribute('aria-labelledby')).toBe(projects.id);
    key(item(root, 'New'), 'ArrowDown');
    expect(document.activeElement).toBe(item(root, 'Recent'));
    key(item(root, 'Recent'), 'ArrowRight');
    await fixture.whenStable();
    expect(document.activeElement).toBe(item(root, 'Website'));
    key(item(root, 'Website'), 'Escape');
    await fixture.whenStable();
    expect(document.activeElement).toBe(item(root, 'Recent'));
    expect(root.querySelectorAll('[role="menu"]').length).toBe(1);
    key(item(root, 'Recent'), 'ArrowLeft');
    await fixture.whenStable();
    expect(document.activeElement).toBe(projects);
    expect(root.querySelector('[role="menu"]')).toBeNull();
  });
  it('opens the last child with Up and exits on Tab without trapping focus', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement;
    key(item(root, 'Projects'), 'ArrowUp');
    await fixture.whenStable();
    expect(document.activeElement).toBe(item(root, 'Recent'));
    expect(key(item(root, 'Recent'), 'Tab').defaultPrevented).toBe(false);
    await fixture.whenStable();
    expect(document.activeElement).toBe(item(root, 'Projects'));
    expect(root.querySelector('[role="menu"]')).toBeNull();
  });
  it('emits commands once, closes after selection, and blocks disabled links', async () => {
    const command = vi.fn();
    const fixture = await setup([
      { label: 'Actions', items: [{ label: 'Run', command }] },
      { label: 'Blocked', disabled: true, command, url: '/blocked' },
    ]);
    const output = vi.fn();
    fixture.componentInstance.onItemClick.subscribe(output);
    const root = fixture.nativeElement;
    item(root, 'Actions').click();
    await fixture.whenStable();
    key(item(root, 'Run'), ' ');
    await fixture.whenStable();
    item(root, 'Blocked').click();
    expect(command).toHaveBeenCalledTimes(1);
    expect(output).toHaveBeenCalledTimes(1);
    expect(item(root, 'Blocked').hasAttribute('href')).toBe(false);
    expect(root.querySelector('[role="menu"]')).toBeNull();
    expect(document.activeElement).toBe(item(root, 'Actions'));
  });
  it('preserves router URLs, query parameters, fragments and external targets', async () => {
    const fixture = await setup([
      { label: 'Router', routerLink: '/menu', queryParams: { q: 'test' }, fragment: 'basic' },
      { label: 'External', url: 'https://angular.dev', target: '_blank' },
    ]);
    const root = fixture.nativeElement;
    expect(item(root, 'Router').getAttribute('href')).toBe('/menu?q=test#basic');
    expect(item(root, 'External').getAttribute('href')).toBe('https://angular.dev');
    expect(item(root, 'External').getAttribute('rel')).toBe('noopener noreferrer');
  });
  it('closes on outside pointer and focus interaction and model replacement', async () => {
    const fixture = await setup();
    const root = fixture.nativeElement;
    for (const type of ['pointerdown', 'focusin']) {
      item(root, 'Projects').click();
      await fixture.whenStable();
      document.body.dispatchEvent(new Event(type, { bubbles: true }));
      await fixture.whenStable();
      expect(root.querySelector('[role="menu"]')).toBeNull();
    }
    item(root, 'Projects').click();
    await fixture.whenStable();
    fixture.componentRef.setInput('model', [{ label: 'Replacement' }]);
    await fixture.whenStable();
    expect(root.querySelector('[role="menu"]')).toBeNull();
    fixture.destroy();
    expect(() => document.body.dispatchEvent(new Event('pointerdown'))).not.toThrow();
  });
  it('renders start, end and item templates with root context', async () => {
    const fixture = TestBed.createComponent(TemplateHost);
    await fixture.whenStable();
    const root = fixture.nativeElement;
    expect(root.textContent).toContain('Brand');
    expect(root.textContent).toContain('Account');
    expect(root.querySelector('em').textContent).toBe('Projects:true');
    item(root, 'Projects').click();
    await fixture.whenStable();
    expect(item(root, 'New').textContent).toContain('New:false');
  });
  it('opens mobile navigation, moves vertically and returns focus to its toggle', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const fixture = await setup();
    const root = fixture.nativeElement;
    const toggle = root.querySelector('.toggle');
    expect(root.querySelector('[role="menubar"]').getAttribute('aria-orientation')).toBe(
      'vertical',
    );
    toggle.click();
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(document.activeElement).toBe(item(root, 'Home'));
    key(item(root, 'Home'), 'ArrowDown');
    expect(document.activeElement).toBe(item(root, 'Projects'));
    key(item(root, 'Projects'), 'Escape');
    await fixture.whenStable();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });
});
