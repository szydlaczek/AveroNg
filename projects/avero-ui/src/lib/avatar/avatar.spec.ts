import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvAvatar, AvAvatarGroup } from './avatar';

@Component({
  imports: [AvAvatar, AvAvatarGroup],
  template: `<av-avatar-group ariaLabel="Project team"
      ><av-avatar label="AE" ariaLabel="Amy Elsner" shape="circle" /><av-avatar
        ariaLabel="Workspace"
        ><span class="custom">A</span></av-avatar
      ></av-avatar-group
    ><av-avatar ariaLabel="Team"
      ><ng-template #icon><span class="custom-icon">◎</span></ng-template></av-avatar
    >`,
})
class Host {}

describe('AvAvatar', () => {
  async function setup() {
    const fixture = TestBed.createComponent(AvAvatar);
    await fixture.whenStable();
    return { fixture, root: fixture.nativeElement as HTMLElement };
  }
  it('shows initials with a full accessible name and configured shape and size', async () => {
    const { fixture, root } = await setup();
    fixture.componentRef.setInput('label', 'AE');
    fixture.componentRef.setInput('ariaLabel', 'Amy Elsner');
    fixture.componentRef.setInput('shape', 'circle');
    fixture.componentRef.setInput('size', 'large');
    await fixture.whenStable();
    expect(root.textContent?.trim()).toBe('AE');
    expect(root.getAttribute('role')).toBe('img');
    expect(root.getAttribute('aria-label')).toBe('Amy Elsner');
    expect(root.getAttribute('data-shape')).toBe('circle');
    expect(root.getAttribute('data-size')).toBe('large');
  });
  it('falls back on image failure, emits once and retries when the source changes', async () => {
    const { fixture, root } = await setup();
    const error = vi.fn();
    fixture.componentInstance.onImageError.subscribe(error);
    fixture.componentRef.setInput('image', 'first.jpg');
    fixture.componentRef.setInput('label', 'AE');
    fixture.componentRef.setInput('imageAlt', 'Amy');
    await fixture.whenStable();
    expect(root.querySelector('img')?.alt).toBe('Amy');
    root.querySelector('img')!.dispatchEvent(new Event('error'));
    await fixture.whenStable();
    expect(root.querySelector('img')).toBeNull();
    expect(root.textContent?.trim()).toBe('AE');
    expect(error).toHaveBeenCalledTimes(1);
    fixture.componentRef.setInput('image', 'second.jpg');
    await fixture.whenStable();
    expect(root.querySelector('img')?.getAttribute('src')).toBe('second.jpg');
    fixture.componentRef.setInput('image', 'first.jpg');
    await fixture.whenStable();
    expect(root.querySelector('img')).not.toBeNull();
  });
  it('uses icons or the default person when an image fails without initials', async () => {
    const { fixture, root } = await setup();
    expect(root.querySelector('svg')).not.toBeNull();
    fixture.componentRef.setInput('icon', 'app-user');
    fixture.componentRef.setInput('image', 'missing.jpg');
    await fixture.whenStable();
    root.querySelector('img')!.dispatchEvent(new Event('error'));
    await fixture.whenStable();
    expect(root.querySelector('.app-user')).not.toBeNull();
    fixture.componentRef.setInput('icon', '');
    await fixture.whenStable();
    expect(root.querySelector('svg')).not.toBeNull();
  });
  it('supports projected content, icon templates and groups without making avatars interactive', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('av-avatar-group')?.getAttribute('role')).toBe('group');
    expect(root.querySelectorAll('av-avatar.grouped')).toHaveLength(2);
    expect(root.querySelector('.custom')?.textContent).toBe('A');
    expect(root.querySelector('.custom-icon')).not.toBeNull();
    expect(root.querySelectorAll('button, [tabindex]')).toHaveLength(0);
  });
});
