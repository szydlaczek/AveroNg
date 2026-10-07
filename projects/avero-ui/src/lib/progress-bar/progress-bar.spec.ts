import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvProgressBar } from './progress-bar';

@Component({
  imports: [AvProgressBar],
  template: `<av-progress-bar [value]="42" aria-label="Files"><ng-template #content let-value>{{ value }}/100 files</ng-template></av-progress-bar>`,
})
class Host {}

describe('AvProgressBar', () => {
  it('normalizes numeric values consistently for the fill and accessibility', async () => {
    const fixture = TestBed.createComponent(AvProgressBar);
    for (const [value, expected] of [[-10, 0], [125, 100], [42.5, 42.5], [NaN, 0], [Infinity, 0], [null, 0], [undefined, 0]]) {
      fixture.componentRef.setInput('value', value);
      await fixture.whenStable();
      expect(fixture.nativeElement.getAttribute('aria-valuenow')).toBe(String(expected));
      expect(fixture.nativeElement.querySelector('.fill').style.width).toBe(`${expected}%`);
      expect(fixture.nativeElement.textContent.trim()).toBe(`${expected}%`);
    }
    expect(fixture.nativeElement.getAttribute('role')).toBe('progressbar');
    expect(fixture.nativeElement.getAttribute('aria-valuemax')).toBe('100');
  });

  it('omits the current value and label while indeterminate and restores them', async () => {
    const fixture = TestBed.createComponent(AvProgressBar);
    fixture.componentRef.setInput('value', 60);
    fixture.componentRef.setInput('mode', 'indeterminate');
    await fixture.whenStable();
    expect(fixture.nativeElement.hasAttribute('aria-valuenow')).toBe(false);
    expect(fixture.nativeElement.querySelector('.label')).toBeNull();
    expect(fixture.nativeElement.querySelector('.fill').style.width).toBe('');
    fixture.componentRef.setInput('mode', 'determinate');
    fixture.componentRef.setInput('showValue', false);
    await fixture.whenStable();
    expect(fixture.nativeElement.getAttribute('aria-valuenow')).toBe('60');
    expect(fixture.nativeElement.querySelector('.label')).toBeNull();
  });

  it('provides the current value to a custom content template', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.label').textContent.trim()).toBe('42/100 files');
    expect(fixture.nativeElement.querySelector('av-progress-bar').getAttribute('aria-label')).toBe('Files');
  });
});
