import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvBadge, AvOverlayBadge } from './badge';

@Component({
  imports: [AvOverlayBadge],
  template: `<av-overlay-badge
    [value]="count()"
    [badgeDisabled]="hidden()"
    badgeLabel="Unread messages"
    severity="danger"
    badgeSize="large"
    ><button (click)="count.set(count() + 1)">Inbox</button></av-overlay-badge
  >`,
})
class Host {
  count = signal(2);
  hidden = signal(false);
}

describe('AvBadge', () => {
  it('distinguishes zero from missing values and updates dot mode', async () => {
    const fixture = TestBed.createComponent(AvBadge);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.classList.contains('dot')).toBe(true);
    fixture.componentRef.setInput('value', 0);
    await fixture.whenStable();
    expect(root.textContent?.trim()).toBe('0');
    expect(root.classList.contains('dot')).toBe(false);
    fixture.componentRef.setInput('value', '99+');
    await fixture.whenStable();
    expect(root.textContent?.trim()).toBe('99+');
    fixture.componentRef.setInput('value', '');
    await fixture.whenStable();
    expect(root.classList.contains('dot')).toBe(true);
    fixture.componentRef.setInput('value', undefined);
    await fixture.whenStable();
    expect(root.classList.contains('dot')).toBe(true);
  });
  it('renders supplied text safely without adding interactive or live semantics', async () => {
    const fixture = TestBed.createComponent(AvBadge);
    fixture.componentRef.setInput('value', '<b>New</b>');
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('b')).toBeNull();
    expect(root.textContent?.trim()).toBe('<b>New</b>');
    expect(root.hasAttribute('role')).toBe(false);
    expect(root.hasAttribute('tabindex')).toBe(false);
    expect(root.hasAttribute('aria-live')).toBe(false);
  });
  it('updates an overlay while keeping projected controls when its badge is hidden', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const badge = root.querySelector('av-badge')!;
    const button = root.querySelector('button')!;
    expect(badge.textContent?.trim()).toBe('2');
    expect(badge.getAttribute('data-size')).toBe('large');
    expect(badge.getAttribute('data-severity')).toBe('danger');
    expect(badge.getAttribute('aria-label')).toBe('Unread messages');
    button.click();
    await fixture.whenStable();
    expect(badge.textContent?.trim()).toBe('3');
    fixture.componentInstance.hidden.set(true);
    await fixture.whenStable();
    expect(badge.classList.contains('badge-disabled')).toBe(true);
    expect(root.querySelector('button')).toBe(button);
    button.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.count()).toBe(4);
    fixture.componentInstance.hidden.set(false);
    await fixture.whenStable();
    expect(badge.textContent?.trim()).toBe('4');
    expect(badge.classList.contains('badge-disabled')).toBe(false);
  });
});
