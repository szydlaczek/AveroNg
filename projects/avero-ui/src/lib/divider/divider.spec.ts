import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvDivider, AvDividerLayout } from './divider';

@Component({
  imports: [AvDivider],
  template: `<av-divider [layout]="layout()" aria-label="Section break">
    @if (visible()) {
      <strong>Details</strong>
    }
  </av-divider>`,
})
class Host {
  readonly layout = signal<AvDividerLayout>('horizontal');
  readonly visible = signal(true);
}

describe('AvDivider', () => {
  it('exposes a non-focusable separator and keeps its orientation in sync', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const divider: HTMLElement = fixture.nativeElement.querySelector('av-divider');
    expect(divider.getAttribute('role')).toBe('separator');
    expect(divider.getAttribute('aria-label')).toBe('Section break');
    expect(divider.getAttribute('aria-orientation')).toBe('horizontal');
    expect(divider.hasAttribute('tabindex')).toBe(false);
    fixture.componentInstance.layout.set('vertical');
    await fixture.whenStable();
    expect(divider.getAttribute('aria-orientation')).toBe('vertical');
    expect(divider.classList.contains('vertical')).toBe(true);
    expect(divider.querySelector('strong')?.textContent).toBe('Details');
    fixture.componentInstance.visible.set(false);
    await fixture.whenStable();
    expect(divider.querySelector('.content')?.textContent).toBe('');
  });

  it('uses only alignments supported by the current orientation', async () => {
    const fixture = TestBed.createComponent(AvDivider);
    fixture.componentRef.setInput('align', 'left');
    fixture.componentRef.setInput('type', 'dashed');
    await fixture.whenStable();
    const divider: HTMLElement = fixture.nativeElement;
    expect(divider.classList.contains('start')).toBe(true);
    expect(divider.style.getPropertyValue('--av-divider-style')).toBe('dashed');
    fixture.componentRef.setInput('layout', 'vertical');
    await fixture.whenStable();
    expect(divider.classList.contains('start')).toBe(false);
    fixture.componentRef.setInput('align', 'bottom');
    await fixture.whenStable();
    expect(divider.classList.contains('end')).toBe(true);
  });
});
