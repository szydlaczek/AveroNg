import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvFluid } from './fluid';
import { AvInput } from '../input/input';
import { AvButton } from '../button/button';
import { AvInputNumber } from '../input-number/input-number';
import { AvToggleButton } from '../toggle-button/toggle-button';

@Component({
  imports: [AvFluid, AvInput, AvButton, AvInputNumber, AvToggleButton],
  template: `<input avInput id="default" /><input avInput id="explicit" fluid />
    <av-fluid [fluid]="enabled()"
      ><div><input avInput id="inherited" /></div>
      <input avInput id="optout" [fluid]="false" />
      <button avButton id="button">Save</button>
      <av-toggle-button id="toggle" />
      <av-input-number id="number" inputId="quantity" label="Quantity" />
      <av-fluid [fluid]="false"
        ><input avInput id="nested" /><input avInput id="override" fluid
      /></av-fluid>
    </av-fluid>`,
})
class Host {
  readonly enabled = signal(true);
}

describe('AvFluid', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const find = (id: string) => fixture.nativeElement.querySelector('#' + id) as HTMLElement;
    return { fixture, find };
  }
  it('inherits across wrappers and preserves defaults outside containers', async () => {
    const { find } = await setup();
    expect(find('default').style.width).toBe('');
    expect(find('explicit').style.width).toBe('100%');
    expect(find('inherited').style.width).toBe('100%');
    expect(find('button').style.width).toBe('100%');
    expect(find('number').style.maxWidth).toBe('none');
  });
  it('honors local overrides and nearest nested containers', async () => {
    const { find } = await setup();
    expect(find('optout').style.width).toBe('auto');
    expect(find('nested').style.width).toBe('');
    expect(find('override').style.width).toBe('100%');
  });
  it('reacts to container changes including existing fluid controls', async () => {
    const { fixture, find } = await setup();
    expect(find('toggle').classList.contains('fluid')).toBe(true);
    fixture.componentInstance.enabled.set(false);
    await fixture.whenStable();
    expect(find('inherited').style.width).toBe('');
    expect(find('number').style.maxWidth).toBe('');
    expect(find('toggle').classList.contains('fluid')).toBe(false);
    expect(find('explicit').style.width).toBe('100%');
  });
  it('does not pass the container width to internal form controls', async () => {
    const { find } = await setup();
    expect(find('number').style.width).toBe('100%');
    expect(find('quantity').style.width).toBe('');
  });
});
