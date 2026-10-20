import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvBind, AvBindAttributes } from './bind';

@Component({
  imports: [AvBind],
  changeDetection: ChangeDetectionStrategy.Default,
  template: `<button class="original" title="Original title" [avBind]="attributes">Action</button
    ><a [avBind]="link">Link</a>`,
})
class Host {
  attributes: AvBindAttributes | null = {
    class: 'active',
    title: 'New title',
    'aria-pressed': false,
    'data-count': 2,
  };
  link: AvBindAttributes = {};
}

describe('AvBind', () => {
  it('updates signal bindings in an OnPush component', async () => {
    @Component({
      imports: [AvBind],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `<button [avBind]="attributes()">Action</button>`,
    })
    class SignalHost {
      readonly attributes = signal<AvBindAttributes>({ 'aria-label': 'Initial', disabled: false });
    }
    const fixture = TestBed.createComponent(SignalHost);
    await fixture.whenStable();
    fixture.componentInstance.attributes.set({ 'aria-label': 'Updated', disabled: true });
    await fixture.whenStable();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.getAttribute('aria-label')).toBe('Updated');
    expect(button.disabled).toBe(true);
  });
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    return { fixture, button, host: fixture.componentInstance };
  }
  it('sets classes, styles, numeric and ARIA attributes and updates existing objects', async () => {
    const { fixture, button, host } = await setup();
    expect(button.className).toBe('active');
    expect(button.getAttribute('aria-pressed')).toBe('false');
    expect(button.dataset['count']).toBe('2');
    Object.assign(host.attributes!, { 'data-count': 3, style: 'color: red', 'aria-pressed': true });
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(button.dataset['count']).toBe('3');
    expect(button.style.color).toBe('red');
    expect(button.getAttribute('aria-pressed')).toBe('true');
  });
  it('handles boolean presence and explicit null removal', async () => {
    const { fixture, button, host } = await setup();
    host.attributes = { disabled: true, title: null, 'aria-disabled': false };
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
    expect(button.hasAttribute('title')).toBe(false);
    expect(button.getAttribute('aria-disabled')).toBe('false');
    host.attributes = { disabled: false };
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(button.disabled).toBe(false);
    expect(button.title).toBe('Original title');
  });
  it('restores original attributes and removes added ones when cleared', async () => {
    const { fixture, button, host } = await setup();
    host.attributes = null;
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(button.className).toBe('original');
    expect(button.title).toBe('Original title');
    expect(button.hasAttribute('data-count')).toBe(false);
    host.attributes = { title: 'Again' };
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(button.title).toBe('Again');
    fixture.destroy();
    expect(button.title).toBe('Original title');
  });
  it('sanitizes URLs and excludes inline handlers and invalid names', async () => {
    const { fixture, button, host } = await setup();
    host.attributes = { onclick: 'alert(1)', 'bad name': 'bad', srcdoc: '<script>bad()</script>' };
    host.link = { href: 'javascript:alert(1)' };
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(button.hasAttribute('onclick')).toBe(false);
    expect(button.hasAttribute('srcdoc')).toBe(false);
    const link: HTMLAnchorElement = fixture.nativeElement.querySelector('a');
    expect(link.getAttribute('href')).toMatch(/^unsafe:/);
    host.link = { href: 'https://example.com', 'aria-label': 'Example' };
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(link.getAttribute('href')).toBe('https://example.com');
  });
});
