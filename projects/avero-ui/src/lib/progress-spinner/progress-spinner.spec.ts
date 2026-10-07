import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvProgressSpinner } from './progress-spinner';

@Component({ imports: [AvProgressSpinner], template: `<av-progress-spinner aria-label="Loading files" /><av-progress-spinner aria-labelledby="task" /><span id="task">Loading results</span>` })
class Host {}

describe('AvProgressSpinner', () => {
  it('exposes an indeterminate progress indicator with an accessible label', async () => {
    const fixture = TestBed.createComponent(AvProgressSpinner);
    fixture.componentRef.setInput('ariaLabel', 'Loading');
    await fixture.whenStable();
    expect(fixture.nativeElement.getAttribute('role')).toBe('progressbar');
    expect(fixture.nativeElement.getAttribute('aria-label')).toBe('Loading');
    expect(fixture.nativeElement.hasAttribute('aria-valuenow')).toBe(false);
    expect(fixture.nativeElement.querySelector('svg').getAttribute('aria-hidden')).toBe('true');
    const host = TestBed.createComponent(Host);
    await host.whenStable();
    const spinners = host.nativeElement.querySelectorAll('av-progress-spinner');
    expect(spinners[0].getAttribute('aria-label')).toBe('Loading files');
    expect(spinners[1].getAttribute('aria-labelledby')).toBe('task');
  });

  it('normalizes stroke widths and animation durations', async () => {
    const fixture = TestBed.createComponent(AvProgressSpinner);
    for (const [width, expected] of [['8', '8'], [20, '10'], [-2, '1'], ['invalid', '2']]) {
      fixture.componentRef.setInput('strokeWidth', width);
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('circle').getAttribute('stroke-width')).toBe(expected);
    }
    for (const [duration, expected] of [['.5s', '0.5s'], ['750ms', '750ms'], ['0s', '2s'], ['invalid', '2s']]) {
      fixture.componentRef.setInput('animationDuration', duration);
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('svg').style.animationDuration).toBe(expected);
    }
    fixture.componentRef.setInput('fill', '#eee');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('circle').getAttribute('fill')).toBe('#eee');
  });
});
