import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvFocusTrap } from './focus-trap';

@Component({
  imports: [AvFocusTrap],
  template: `<button id="outside">Outside</button>
    <div id="trap" [avFocusTrap]="enabled()">
      <input id="first" /><button disabled>Disabled</button>
      <div style="display:none"><button>Hidden</button></div>
      <div inert><button>Inert</button></div>
      <button tabindex="-1">Skipped</button>
      @if (extra()) {
        <button id="extra">Extra</button>
      }
      <button id="last">Last</button>
    </div>`,
})
class Host {
  readonly enabled = signal(true);
  readonly extra = signal(false);
}

describe('AvFocusTrap', () => {
  function tab(element: HTMLElement, shiftKey = false) {
    element.focus();
    const event = new KeyboardEvent('keydown', {
      key: 'Tab',
      shiftKey,
      bubbles: true,
      cancelable: true,
    });
    element.dispatchEvent(event);
    return event;
  }
  it('cycles in both directions and skips disabled, hidden, inert and negative tabindex controls', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const first = fixture.nativeElement.querySelector('#first');
    const last = fixture.nativeElement.querySelector('#last');
    tab(first);
    expect(document.activeElement).toBe(last);
    expect(tab(last).defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(first);
    tab(first, true);
    expect(document.activeElement).toBe(last);
    fixture.componentInstance.extra.set(true);
    await fixture.whenStable();
    tab(first);
    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('#extra'));
  });
  it('does not steal focus on activation and allows normal navigation when disabled', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const outside = fixture.nativeElement.querySelector('#outside');
    outside.focus();
    fixture.componentInstance.enabled.set(false);
    await fixture.whenStable();
    expect(tab(fixture.nativeElement.querySelector('#last')).defaultPrevented).toBe(false);
    outside.focus();
    fixture.componentInstance.enabled.set(true);
    await fixture.whenStable();
    expect(document.activeElement).toBe(outside);
  });
  it('focuses an empty container and restores its temporary tabindex', async () => {
    @Component({
      imports: [AvFocusTrap],
      template: `<div [avFocusTrap]="enabled()">
        <button tabindex="-1">Programmatic focus</button>
      </div>`,
    })
    class EmptyHost {
      readonly enabled = signal(true);
    }
    const fixture = TestBed.createComponent(EmptyHost);
    await fixture.whenStable();
    const container = fixture.nativeElement.querySelector('div');
    tab(fixture.nativeElement.querySelector('button'));
    expect(document.activeElement).toBe(container);
    expect(container.getAttribute('tabindex')).toBe('-1');
    fixture.componentInstance.enabled.set(false);
    await fixture.whenStable();
    expect(container.hasAttribute('tabindex')).toBe(false);
  });
  it('respects positive tabindex, radio selection and closed details', async () => {
    @Component({
      imports: [AvFocusTrap],
      template: `<div avFocusTrap>
        <button id="second" tabindex="2">Second</button
        ><button id="first" tabindex="1">First</button> <input type="radio" name="choice" /><input
          id="selected"
          type="radio"
          name="choice"
          checked
        />
        <details>
          <summary id="summary">Details</summary>
          <button>Hidden inside details</button>
        </details>
      </div>`,
    })
    class OrderedHost {}
    const fixture = TestBed.createComponent(OrderedHost);
    await fixture.whenStable();
    const find = (id: string) => fixture.nativeElement.querySelector('#' + id);
    tab(find('first'));
    expect(document.activeElement).toBe(find('second'));
    tab(find('second'));
    expect(document.activeElement).toBe(find('selected'));
    tab(find('selected'));
    expect(document.activeElement).toBe(find('summary'));
    tab(find('summary'));
    expect(document.activeElement).toBe(find('first'));
  });
  it('lets the innermost enabled trap handle events and cleans up on destroy', async () => {
    @Component({
      imports: [AvFocusTrap],
      template: `<div avFocusTrap>
        <button>Outer</button>
        <div avFocusTrap><button id="inner">Inner</button></div>
      </div>`,
    })
    class NestedHost {}
    const fixture = TestBed.createComponent(NestedHost);
    await fixture.whenStable();
    const inner = fixture.nativeElement.querySelector('#inner');
    tab(inner);
    expect(document.activeElement).toBe(inner);
    tab(inner, true);
    expect(document.activeElement).toBe(inner);
    fixture.destroy();
  });
});
