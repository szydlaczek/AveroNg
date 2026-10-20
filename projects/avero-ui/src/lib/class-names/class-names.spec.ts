import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvClassNames, AvClassValue } from './class-names';

@Component({
  imports: [AvClassNames],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<div class="static" [avClass]="classes()"></div>`,
})
class Host {
  readonly classes = signal<AvClassValue>(null);
}

describe('AvClassNames', () => {
  async function setup(classes: AvClassValue) {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.classes.set(classes);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement.querySelector('div');
    return { fixture, element, host: fixture.componentInstance };
  }
  it('combines nested arrays, whitespace-separated strings and truthy maps', async () => {
    const { element } = await setup([
      'one two',
      ['three\tfour', ['one', { 'five six': 1, absent: false }]],
      null,
      false,
      undefined,
    ]);
    expect(Array.from(element.classList).sort()).toEqual(
      ['static', 'one', 'two', 'three', 'four', 'five', 'six'].sort(),
    );
  });
  it('updates signal bindings and preserves existing static and unrelated classes', async () => {
    const { fixture, element, host } = await setup(['static', 'old', { enabled: true }]);
    element.classList.add('unrelated');
    host.classes.set({ 'new active': true, enabled: false });
    await fixture.whenStable();
    expect(Array.from(element.classList).sort()).toEqual(
      ['static', 'unrelated', 'new', 'active'].sort(),
    );
    host.classes.set(null);
    await fixture.whenStable();
    expect(Array.from(element.classList).sort()).toEqual(['static', 'unrelated']);
  });
  it('keeps duplicate classes until all active references disappear', async () => {
    const { fixture, element, host } = await setup(['shared', { shared: true }]);
    host.classes.set(['shared', { shared: false }]);
    await fixture.whenStable();
    expect(element.classList.contains('shared')).toBe(true);
    fixture.destroy();
    expect(element.className).toBe('static');
  });
  it('handles circular arrays and whitespace-only values without errors', async () => {
    const circular: AvClassValue[] = ['safe', '  \n\t '];
    circular.push(circular);
    const { element } = await setup(circular);
    expect(element.className).toBe('static safe');
  });
  it('observes in-place changes when the host is checked', async () => {
    @Component({
      imports: [AvClassNames],
      changeDetection: ChangeDetectionStrategy.Default,
      template: `<div [avClass]="classes"></div>`,
    })
    class MutableHost {
      classes = { enabled: true, disabled: false };
    }
    const fixture = TestBed.createComponent(MutableHost);
    await fixture.whenStable();
    fixture.componentInstance.classes.enabled = false;
    fixture.componentInstance.classes.disabled = true;
    fixture.changeDetectorRef.markForCheck();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('div').className).toBe('disabled');
  });
});
