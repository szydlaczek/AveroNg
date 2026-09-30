import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AvDock, AvDockItem } from './dock';

@Component({
  imports: [AvDock],
  template: `<av-dock [model]="[{ label: 'Files' }]"
    ><ng-template #item let-item let-index="index"
      ><strong>{{ index }}: {{ item.label }}</strong></ng-template
    ></av-dock
  >`,
})
class TemplateHost {}

describe('AvDock', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));
  async function setup(
    items: AvDockItem[] = [
      { label: 'Files' },
      { label: 'Disabled', disabled: true },
      { label: 'Messages' },
    ],
  ) {
    const fixture = TestBed.createComponent(AvDock);
    fixture.componentRef.setInput('model', items);
    await fixture.whenStable();
    return fixture;
  }
  function key(element: HTMLElement, value: string) {
    const event = new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true });
    element.dispatchEvent(event);
    return event;
  }
  it('labels its menu and items, omits hidden items and exposes one tab stop', async () => {
    const fixture = await setup([
      { label: 'Files' },
      { label: 'Hidden', visible: false },
      { label: 'Disabled', disabled: true },
    ]);
    fixture.componentRef.setInput('ariaLabelledBy', 'heading');
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelectorAll('[role="menuitem"]').length).toBe(2);
    expect(root.querySelectorAll('[tabindex="0"]').length).toBe(1);
    expect(root.querySelector('[role="menu"]')?.getAttribute('aria-labelledby')).toBe('heading');
    expect(root.querySelector('[role="menu"]')?.hasAttribute('aria-label')).toBe(false);
    expect(root.querySelector('[role="menuitem"]')?.getAttribute('aria-label')).toBe('Files');
  });
  it.each(['bottom', 'top', 'left', 'right'])(
    'supports keyboard navigation at %s',
    async (position) => {
      const fixture = await setup();
      fixture.componentRef.setInput('position', position);
      await fixture.whenStable();
      const items = fixture.nativeElement.querySelectorAll(
        '[role="menuitem"]',
      ) as NodeListOf<HTMLElement>;
      const vertical = position === 'left' || position === 'right';
      items[0].focus();
      key(items[0], vertical ? 'ArrowDown' : 'ArrowRight');
      expect(document.activeElement).toBe(items[2]);
      key(items[2], vertical ? 'ArrowDown' : 'ArrowRight');
      expect(document.activeElement).toBe(items[0]);
      key(items[0], vertical ? 'ArrowUp' : 'ArrowLeft');
      expect(document.activeElement).toBe(items[2]);
      key(items[2], 'Home');
      expect(document.activeElement).toBe(items[0]);
      key(items[0], 'End');
      expect(document.activeElement).toBe(items[2]);
      await fixture.whenStable();
      expect(items[2].tabIndex).toBe(0);
      expect(items[0].tabIndex).toBe(-1);
      expect(key(items[2], 'Tab').defaultPrevented).toBe(false);
      expect(fixture.nativeElement.querySelector('ul').getAttribute('aria-orientation')).toBe(
        vertical ? 'vertical' : 'horizontal',
      );
    },
  );
  it('activates once with Enter/Space and blocks disabled commands and links', async () => {
    const command = vi.fn();
    const fixture = await setup([
      { label: 'Files', command },
      { label: 'Disabled', disabled: true, url: '/blocked', command },
    ]);
    const emitted = vi.fn();
    fixture.componentInstance.onItemClick.subscribe(emitted);
    const items = fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>;
    items[0].focus();
    key(items[0], 'Enter');
    key(items[0], ' ');
    items[1].click();
    expect(command).toHaveBeenCalledTimes(2);
    expect(emitted).toHaveBeenCalledTimes(2);
    expect(items[1].hasAttribute('href')).toBe(false);
  });
  it('preserves router and external link destinations', async () => {
    const fixture = await setup([
      { label: 'Page', routerLink: '/page', queryParams: { q: 'dock' }, fragment: 'usage' },
      { label: 'Docs', url: 'https://angular.dev', target: '_blank' },
    ]);
    const items = fixture.nativeElement.querySelectorAll('a') as NodeListOf<HTMLAnchorElement>;
    expect(items[0].getAttribute('href')).toBe('/page?q=dock#usage');
    expect(items[1].getAttribute('href')).toBe('https://angular.dev');
    expect(items[1].rel).toBe('noopener noreferrer');
  });
  it('recovers focus after the focused item is removed or disabled', async () => {
    const first = { label: 'Files' };
    const second = { label: 'Messages' };
    const fixture = await setup([first, second]);
    fixture.nativeElement.querySelector('a').focus();
    await fixture.whenStable();
    fixture.componentRef.setInput('model', [second]);
    await fixture.whenStable();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Messages');
    fixture.componentRef.setInput('model', [{ ...second, disabled: true }]);
    await fixture.whenStable();
    expect(document.activeElement?.getAttribute('role')).toBe('menu');
  });
  it('renders custom content inside the named menuitem', async () => {
    const fixture = TestBed.createComponent(TemplateHost);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="menuitem"] strong').textContent).toBe(
      '0: Files',
    );
  });
  it('keeps empty menus keyboard reachable', async () => {
    const fixture = await setup([]);
    const menu = fixture.nativeElement.querySelector('ul');
    menu.focus();
    expect(() => key(menu, 'ArrowRight')).not.toThrow();
    expect(menu.tabIndex).toBe(0);
  });
});
