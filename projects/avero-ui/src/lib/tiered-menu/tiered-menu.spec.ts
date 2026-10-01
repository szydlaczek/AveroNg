import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AvTieredMenu, AvTieredMenuItem } from './tiered-menu';

@Component({
  imports: [AvTieredMenu],
  template: `<av-tiered-menu [model]="items"
    ><ng-template #item let-item let-hasSubmenu="hasSubmenu"
      ><em>{{ item.label }}:{{ hasSubmenu }}</em></ng-template
    ></av-tiered-menu
  >`,
})
class TemplateHost {
  items = [{ label: 'Files', items: [{ label: 'New' }] }];
}

describe('AvTieredMenu', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));
  const items: AvTieredMenuItem[] = [
    { label: 'File', items: [{ label: 'New', items: [{ label: 'Document' }] }, { label: 'Open' }] },
    { label: 'Disabled', disabled: true },
    { separator: true },
    { label: 'Hidden', visible: false },
    { label: 'Print' },
    { label: 'Preview' },
  ];
  async function setup(model = items, popup = false) {
    const fixture = TestBed.createComponent(AvTieredMenu);
    fixture.componentRef.setInput('model', model);
    fixture.componentRef.setInput('popup', popup);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const action = (label: string) =>
      root.querySelector<HTMLElement>(`[role="menuitem"][aria-label="${label}"]`)!;
    const key = async (value: string) => {
      const event = new KeyboardEvent('keydown', { key: value, bubbles: true, cancelable: true });
      document.activeElement?.dispatchEvent(event);
      await fixture.whenStable();
      return event;
    };
    return { fixture, root, action, key };
  }
  it('renders an inline vertical menubar with one tab stop and skips unavailable entries', async () => {
    const s = await setup();
    expect(s.root.querySelector('[role="menubar"]')?.getAttribute('aria-orientation')).toBe(
      'vertical',
    );
    expect(s.root.querySelectorAll('[tabindex="0"]').length).toBe(1);
    expect(s.action('Hidden')).toBeNull();
    s.action('File').focus();
    await s.key('ArrowDown');
    expect(document.activeElement).toBe(s.action('Print'));
    await s.key('End');
    expect(document.activeElement).toBe(s.action('Preview'));
    await s.key('Home');
    expect(document.activeElement).toBe(s.action('File'));
    await s.key('p');
    expect(document.activeElement).toBe(s.action('Print'));
    await s.key('p');
    expect(document.activeElement).toBe(s.action('Preview'));
  });
  it('opens multiple levels with arrows and closes only the current submenu on Escape', async () => {
    const s = await setup();
    s.action('File').focus();
    await s.key('ArrowRight');
    expect(document.activeElement).toBe(s.action('New'));
    const submenu = s.root.querySelector('[role="menu"]')!;
    expect(submenu.getAttribute('aria-labelledby')).toBe(s.action('File').id);
    expect(s.action('File').getAttribute('aria-controls')).toBe(submenu.id);
    await s.key('ArrowRight');
    expect(document.activeElement).toBe(s.action('Document'));
    await s.key('Escape');
    expect(document.activeElement).toBe(s.action('New'));
    expect(s.action('Document')).toBeNull();
    await s.key('ArrowLeft');
    expect(document.activeElement).toBe(s.action('File'));
    expect(s.root.querySelector('[role="menu"]')).toBeNull();
  });
  it('toggles a branch with Enter and Space, ignores repeats, and activates commands once', async () => {
    const command = vi.fn();
    const s = await setup([{ label: 'File', items: [{ label: 'New', command }] }]);
    const output = vi.fn();
    s.fixture.componentInstance.onItemClick.subscribe(output);
    s.action('File').focus();
    await s.key('Enter');
    expect(document.activeElement).toBe(s.action('New'));
    s.action('File').focus();
    await s.key(' ');
    expect(s.action('New')).toBeNull();
    await s.key('ArrowRight');
    await s.key('Enter');
    expect(command).toHaveBeenCalledTimes(1);
    expect(output).toHaveBeenCalledTimes(1);
    expect(s.fixture.componentInstance.visible()).toBe(true);
    expect(document.activeElement).toBe(s.action('File'));
  });
  it('opens submenus on hover without stealing focus and switches branches', async () => {
    const s = await setup();
    s.action('Print').focus();
    s.action('File').parentElement!.dispatchEvent(new MouseEvent('mouseenter'));
    await s.fixture.whenStable();
    expect(s.action('New')).not.toBeNull();
    expect(document.activeElement).toBe(s.action('Print'));
    s.action('Print').parentElement!.dispatchEvent(new MouseEvent('mouseenter'));
    await s.fixture.whenStable();
    expect(s.action('New')).toBeNull();
  });
  it('manages popup trigger attributes, focus, outside dismissal and listener cleanup', async () => {
    const s = await setup(items, true);
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    const show = vi.fn(),
      hide = vi.fn();
    s.fixture.componentInstance.onShow.subscribe(show);
    s.fixture.componentInstance.onHide.subscribe(hide);
    trigger.addEventListener('click', (event) => s.fixture.componentInstance.toggle(event));
    trigger.click();
    await s.fixture.whenStable();
    expect(trigger.getAttribute('aria-haspopup')).toBe('menu');
    expect(trigger.getAttribute('aria-controls')).toBe(s.root.querySelector('[role="menu"]')?.id);
    expect(document.activeElement).toBe(s.action('File'));
    await s.key('Escape');
    expect(document.activeElement).toBe(trigger);
    expect(s.fixture.componentInstance.visible()).toBe(false);
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.hasAttribute('aria-controls')).toBe(false);
    trigger.click();
    await s.fixture.whenStable();
    document.body.click();
    await s.fixture.whenStable();
    expect(show).toHaveBeenCalledTimes(2);
    expect(hide).toHaveBeenCalledTimes(2);
    trigger.click();
    await s.fixture.whenStable();
    const remove = vi.spyOn(document, 'removeEventListener');
    s.fixture.destroy();
    expect(remove).toHaveBeenCalledWith('pointerdown', expect.any(Function), true);
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    remove.mockRestore();
    trigger.remove();
  });
  it('closes on a second trigger click after the browser moves focus to the trigger', async () => {
    const s = await setup(items, true);
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.addEventListener('click', (event) => s.fixture.componentInstance.toggle(event));
    trigger.click();
    await s.fixture.whenStable();
    expect(document.activeElement).toBe(s.action('File'));
    trigger.focus();
    expect(s.fixture.componentInstance.visible()).toBe(true);
    trigger.click();
    await s.fixture.whenStable();
    expect(s.fixture.componentInstance.visible()).toBe(false);
    expect(document.activeElement).toBe(trigger);
    s.fixture.destroy();
    trigger.remove();
  });
  it('closes submenus on Tab without preventing normal tab navigation', async () => {
    const s = await setup();
    s.action('File').focus();
    await s.key('ArrowRight');
    expect((await s.key('Tab')).defaultPrevented).toBe(false);
    expect(s.action('New')).toBeNull();
    expect(document.activeElement).toBe(s.action('File'));
  });
  it('blocks disabled commands and preserves navigation attributes', async () => {
    const command = vi.fn();
    const s = await setup([
      { label: 'Blocked', disabled: true, command, url: '/blocked' },
      {
        label: 'Router',
        routerLink: '/button',
        queryParams: { q: 'test' },
        fragment: 'basic',
        target: '_blank',
      },
      { label: 'External', url: 'https://angular.dev', target: '_blank' },
    ]);
    s.action('Blocked').click();
    expect(command).not.toHaveBeenCalled();
    expect(s.action('Blocked').hasAttribute('href')).toBe(false);
    expect(s.action('Router').getAttribute('href')).toBe('/button?q=test#basic');
    expect(s.action('Router').getAttribute('rel')).toBe('noopener noreferrer');
    expect(s.action('External').getAttribute('target')).toBe('_blank');
  });
  it('closes stale branches and recovers focus when the model is replaced', async () => {
    const s = await setup();
    s.action('File').focus();
    await s.key('ArrowRight');
    s.fixture.componentRef.setInput('model', [{ label: 'Replacement' }]);
    await s.fixture.whenStable();
    expect(s.action('New')).toBeNull();
    expect(document.activeElement).toBe(s.action('Replacement'));
  });
  it('exposes hasSubmenu to custom templates', async () => {
    const fixture = TestBed.createComponent(TemplateHost);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Files:true');
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('New:false');
  });
});
