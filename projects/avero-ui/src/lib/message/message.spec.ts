import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvMessage } from './message';

@Component({
  imports: [AvMessage],
  template: `<av-message
    ><ng-template #icon><b>★</b></ng-template
    ><strong>Saved</strong></av-message
  >`,
})
class Host {}

describe('AvMessage', () => {
  it('uses a polite status by default and an alert for errors, with an opt-out', async () => {
    const fixture = TestBed.createComponent(AvMessage);
    fixture.componentRef.setInput('text', 'Information');
    await fixture.whenStable();
    expect(fixture.nativeElement.getAttribute('role')).toBe('status');
    expect(fixture.nativeElement.textContent).toContain('Information');
    fixture.componentRef.setInput('severity', 'error');
    await fixture.whenStable();
    expect(fixture.nativeElement.getAttribute('role')).toBe('alert');
    fixture.componentRef.setInput('messageRole', 'status');
    await fixture.whenStable();
    expect(fixture.nativeElement.getAttribute('role')).toBe('status');
    fixture.componentRef.setInput('messageRole', 'none');
    await fixture.whenStable();
    expect(fixture.nativeElement.hasAttribute('role')).toBe(false);
  });
  it('renders custom icons and projected content without making the icon an announcement', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.icon[aria-hidden="true"] b').textContent).toBe(
      '★',
    );
    expect(fixture.nativeElement.querySelector('.content strong').textContent).toBe('Saved');
  });
});
