import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AvMenu, AvMenuItem } from './menu';

@Component({
  imports: [AvMenu],
  template: `<av-menu [model]="[{ label: 'Group', items: [{ label: 'Action' }] }]"
    ><ng-template #start>Start</ng-template
    ><ng-template #submenuheader let-item
      ><strong>{{ item.label }}</strong></ng-template
    ><ng-template #item let-item
      ><em>{{ item.label }}</em></ng-template
    ><ng-template #end>End</ng-template></av-menu
  >`,
})
class TemplateHost {}

describe('AvMenu', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));
  async function setup(
    model: AvMenuItem[] = [
      { label: 'First' },
      { label: 'Disabled', disabled: true },
      { label: 'Last' },
    ],
    popup = false,
  ) {
    const fixture = TestBed.createComponent(AvMenu);
    fixture.componentRef.setInput('model', model);
    fixture.componentRef.setInput('popup', popup);
    await fixture.whenStable();
    return fixture;
  }
  function key(element: HTMLElement, value: string) {
    const event = new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true });
    element.dispatchEvent(event);
    return event;
  }
  it('labels groups, filters hidden items and exposes a single tab stop', async () => {
    const fixture = await setup([
      { label: 'Tools', items: [{ label: 'Open' }, { label: 'Hidden', visible: false }] },
      { separator: true },
    ]);
    fixture.componentRef.setInput('ariaLabelledBy', 'heading');
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelectorAll('[role="menuitem"]').length).toBe(1);
    expect(root.querySelectorAll('[tabindex="0"]').length).toBe(1);
    expect(root.querySelector('[role="menu"]')?.getAttribute('aria-labelledby')).toBe('heading');
    const groupId = root.querySelector('[role="group"]')?.getAttribute('aria-labelledby');
    expect(root.querySelector('#' + groupId)?.textContent?.trim()).toBe('Tools');
    expect(root.querySelector('[role="separator"]')).not.toBeNull();
  });
  it('wraps arrow navigation, skips disabled items, supports Home/End and typeahead', async () => {
    const fixture = await setup();
    const items = fixture.nativeElement.querySelectorAll('[role="menuitem"]');
    items[0].focus();
    key(items[0], 'ArrowDown');
    expect(document.activeElement).toBe(items[2]);
    key(items[2], 'ArrowDown');
    expect(document.activeElement).toBe(items[0]);
    key(items[0], 'ArrowUp');
    expect(document.activeElement).toBe(items[2]);
    key(items[2], 'Home');
    expect(document.activeElement).toBe(items[0]);
    key(items[0], 'End');
    expect(document.activeElement).toBe(items[2]);
    key(items[2], 'f');
    expect(document.activeElement).toBe(items[0]);
    expect(key(items[0], 'Tab').defaultPrevented).toBe(false);
  });
  it('activates once per Enter/Space and blocks disabled groups and actions', async () => {
    const command = vi.fn();
    const fixture = await setup([
      { label: 'Run', command },
      {
        label: 'Disabled group',
        disabled: true,
        items: [{ label: 'Blocked', command, url: '/blocked' }],
      },
    ]);
    const emitted = vi.fn();
    fixture.componentInstance.onItemClick.subscribe(emitted);
    const items = fixture.nativeElement.querySelectorAll('[role="menuitem"]');
    items[0].focus();
    key(items[0], 'Enter');
    key(items[0], ' ');
    items[1].click();
    expect(command).toHaveBeenCalledTimes(2);
    expect(emitted).toHaveBeenCalledTimes(2);
    expect(items[1].getAttribute('aria-disabled')).toBe('true');
    expect(items[1].hasAttribute('href')).toBe(false);
  });
  it('keeps router and external links intact', async () => {
    const fixture = await setup([
      { label: 'Router', routerLink: '/dock', queryParams: { q: 'menu' }, fragment: 'basic' },
      { label: 'External', url: 'https://angular.dev', target: '_blank' },
    ]);
    const links = fixture.nativeElement.querySelectorAll('a');
    expect(links[0].getAttribute('href')).toBe('/dock?q=menu#basic');
    expect(links[1].getAttribute('href')).toBe('https://angular.dev');
    expect(links[1].rel).toBe('noopener noreferrer');
  });
  it.each(['Escape', 'Tab', 'Enter'])('opens a popup and returns focus with %s', async (value) => {
    const fixture = await setup(undefined, true);
    const trigger = document.createElement('button');
    trigger.setAttribute('aria-expanded', 'false');
    document.body.append(trigger);
    try {
      trigger.addEventListener('click', (event) => fixture.componentInstance.toggle(event));
      trigger.click();
      await fixture.whenStable();
      expect(fixture.componentInstance.visible()).toBe(true);
      expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
      expect(trigger.getAttribute('aria-expanded')).toBe('true');
      expect(document.activeElement?.getAttribute('role')).toBe('menuitem');
      key(document.activeElement as HTMLElement, value);
      await fixture.whenStable();
      expect(fixture.componentInstance.visible()).toBe(false);
      expect(document.activeElement).toBe(trigger);
      expect(trigger.getAttribute('aria-expanded')).toBe('false');
      expect(trigger.hasAttribute('aria-controls')).toBe(false);
    } finally {
      fixture.destroy();
      trigger.remove();
    }
  });
  it('dismisses on outside interaction without stealing focus and cleans up on destroy', async () => {
    const fixture = await setup(undefined, true);
    const trigger = document.createElement('button');
    document.body.append(trigger);
    try {
      trigger.addEventListener('click', (event) => fixture.componentInstance.show(event));
      trigger.click();
      await fixture.whenStable();
      document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      expect(fixture.componentInstance.visible()).toBe(false);
      trigger.click();
      await fixture.whenStable();
      fixture.destroy();
      expect(trigger.hasAttribute('aria-expanded')).toBe(false);
    } finally {
      trigger.remove();
    }
  });
  it('recovers focus when the active item is removed', async () => {
    const first = { label: 'First' },
      last = { label: 'Last' };
    const fixture = await setup([first, last]);
    fixture.nativeElement.querySelector('[role="menuitem"]').focus();
    await fixture.whenStable();
    fixture.componentRef.setInput('model', [last]);
    await fixture.whenStable();
    expect(document.activeElement?.getAttribute('aria-label')).toBe('Last');
  });
  it('renders all template slots', async () => {
    const fixture = TestBed.createComponent(TemplateHost);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('em').textContent).toBe('Action');
    expect(fixture.nativeElement.querySelector('.group-heading strong').textContent).toBe('Group');
    expect(fixture.nativeElement.querySelectorAll('.slot').length).toBe(2);
  });
  it('handles empty menus', async () => {
    const fixture = await setup([]);
    const menu = fixture.nativeElement.querySelector('[role="menu"]');
    expect(menu.tabIndex).toBe(0);
    expect(() => key(menu, 'ArrowDown')).not.toThrow();
  });
});
