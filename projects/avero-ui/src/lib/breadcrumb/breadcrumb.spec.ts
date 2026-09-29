import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AvBreadcrumb } from './breadcrumb';

@Component({
  imports: [AvBreadcrumb],
  template: `<av-breadcrumb [model]="[{ label: 'Page' }]"
    ><ng-template #item let-item
      ><strong>{{ item.label }}</strong></ng-template
    ><ng-template #separator>/</ng-template></av-breadcrumb
  >`,
})
class TemplateHost {}

describe('AvBreadcrumb', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideRouter([])] }));
  it('filters hidden items, adds home and marks only the last visible item current', async () => {
    const fixture = TestBed.createComponent(AvBreadcrumb);
    fixture.componentRef.setInput('home', { label: 'Home', routerLink: '/' });
    fixture.componentRef.setInput('model', [
      { label: 'Page' },
      { label: 'Hidden', visible: false },
    ]);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelectorAll('li').length).toBe(2);
    expect(el.querySelector('[aria-current]')?.textContent?.trim()).toBe('Page');
    expect(el.querySelector('.separator')?.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('a')?.getAttribute('href')).toBe('/');
  });
  it('runs commands and emits events but leaves disabled items inert', async () => {
    const fixture = TestBed.createComponent(AvBreadcrumb);
    const command = vi.fn();
    const emitted = vi.fn();
    fixture.componentInstance.onItemClick.subscribe(emitted);
    fixture.componentRef.setInput('model', [
      { label: 'Run', command },
      { label: 'Disabled', command, disabled: true },
    ]);
    await fixture.whenStable();
    fixture.nativeElement.querySelector('button').click();
    fixture.nativeElement.querySelector('[aria-disabled]').click();
    expect(command).toHaveBeenCalledTimes(1);
    expect(emitted).toHaveBeenCalledTimes(1);
    expect(fixture.nativeElement.querySelectorAll('button').length).toBe(1);
  });
  it('preserves external links and landmark labels', async () => {
    const fixture = TestBed.createComponent(AvBreadcrumb);
    fixture.componentRef.setInput('ariaLabelledBy', 'heading');
    fixture.componentRef.setInput('model', [
      { label: 'Docs', url: 'https://angular.dev', target: '_blank' },
    ]);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('a').rel).toBe('noopener noreferrer');
    expect(fixture.nativeElement.querySelector('nav').getAttribute('aria-labelledby')).toBe(
      'heading',
    );
    expect(fixture.nativeElement.querySelector('nav').hasAttribute('aria-label')).toBe(false);
  });
  it('renders item templates inside the current item', async () => {
    const fixture = TestBed.createComponent(TemplateHost);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[aria-current] strong').textContent).toBe('Page');
  });
});
