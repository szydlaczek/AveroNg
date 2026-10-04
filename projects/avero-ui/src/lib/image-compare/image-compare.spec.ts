import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvImageCompare } from './image-compare';

@Component({
  imports: [AvImageCompare],
  template: `<av-image-compare [(value)]="value"
    ><ng-template #left><img src="before.jpg" alt="Before editing" /></ng-template
    ><ng-template #right><img src="after.jpg" alt="After editing" /></ng-template
  ></av-image-compare>`,
})
class Host {
  value = signal(35);
}

describe('AvImageCompare', () => {
  async function setup() {
    const fixture = TestBed.createComponent(AvImageCompare);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const input = root.querySelector('input')!;
    const changes: number[] = [],
      commits: number[] = [];
    fixture.componentInstance.onChange.subscribe((event) => changes.push(event.value));
    fixture.componentInstance.onSlideEnd.subscribe((event) => commits.push(event.value));
    const key = async (key: string) => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      await fixture.whenStable();
    };
    return { fixture, root, input, changes, commits, key };
  }
  it('renders both templates and synchronizes native input with the controlled model', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelectorAll('img')).toHaveLength(2);
    expect(root.querySelector<HTMLInputElement>('input')!.value).toBe('35');
    const input = root.querySelector('input')!;
    input.value = '73';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(73);
    expect((root.querySelector('.left') as HTMLElement).style.clipPath).toBe('inset(0 27% 0 0)');
    fixture.componentInstance.value.set(20);
    await fixture.whenStable();
    expect(input.value).toBe('20');
  });
  it('emits continuous changes separately from committed changes', async () => {
    const { fixture, input, changes, commits } = await setup();
    input.value = '70';
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(changes).toEqual([70]);
    expect(commits).toEqual([]);
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(changes).toEqual([70]);
    expect(commits).toEqual([70]);
  });
  it('supports arrows, page keys and endpoints without leaving the range', async () => {
    const { input, key } = await setup();
    await key('ArrowUp');
    expect(input.value).toBe('49');
    await key('ArrowDown');
    expect(input.value).toBe('50');
    await key('PageUp');
    expect(input.value).toBe('60');
    await key('PageDown');
    expect(input.value).toBe('50');
    await key('Home');
    await key('ArrowLeft');
    expect(input.value).toBe('0');
    await key('End');
    await key('ArrowRight');
    expect(input.value).toBe('100');
  });
  it('blocks interaction when disabled and preserves externally controlled values', async () => {
    const { fixture, input, key, changes, commits } = await setup();
    fixture.componentRef.setInput('disabled', true);
    await fixture.whenStable();
    expect(input.disabled).toBe(true);
    await key('End');
    input.value = '90';
    input.dispatchEvent(new Event('input'));
    input.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(50);
    expect(changes).toEqual([]);
    expect(commits).toEqual([]);
    fixture.componentRef.setInput('value', 25);
    await fixture.whenStable();
    expect(input.value).toBe('25');
  });
  it('normalizes invalid values and forwards accessible labels to the native slider', async () => {
    const { fixture, input, changes } = await setup();
    fixture.componentRef.setInput('value', Infinity);
    await fixture.whenStable();
    expect(input.value).toBe('50');
    fixture.componentRef.setInput('value', 150);
    await fixture.whenStable();
    expect(input.value).toBe('100');
    fixture.componentRef.setInput('value', -10);
    await fixture.whenStable();
    expect(input.value).toBe('0');
    fixture.componentRef.setInput('ariaLabelledBy', 'comparison-title');
    fixture.componentRef.setInput('ariaDescribedBy', 'comparison-help');
    await fixture.whenStable();
    expect(input.getAttribute('aria-labelledby')).toBe('comparison-title');
    expect(input.getAttribute('aria-describedby')).toBe('comparison-help');
    expect(input.getAttribute('aria-label')).toBeNull();
    expect(input.getAttribute('aria-valuetext')).toBe('Before 0%, After 100%');
    expect(changes).toEqual([]);
  });
});
