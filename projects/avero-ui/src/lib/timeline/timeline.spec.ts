import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  AvTimeline,
  AvTimelineContent,
  AvTimelineMarker,
  AvTimelineOpposite,
  AvTimelineLayout,
  AvTimelineAlign,
} from './timeline';
@Component({
  imports: [AvTimeline, AvTimelineContent, AvTimelineMarker, AvTimelineOpposite],
  template: `<av-timeline [value]="items()" [layout]="layout()" [align]="align()" label="History">
    <ng-template
      [avTimelineContent]="items()"
      let-item
      let-index="index"
      let-first="first"
      let-last="last"
      ><button (click)="selected = item.name">
        {{ item.name }}:{{ index }}:{{ first }}:{{ last }}
      </button></ng-template
    >
    <ng-template [avTimelineOpposite]="items()" let-item>{{ item.date }}</ng-template>
    <ng-template [avTimelineMarker]="items()" let-index="index"
      ><span class="custom">{{ index + 1 }}</span></ng-template
    >
  </av-timeline>`,
})
class Host {
  readonly items = signal([
    { name: 'Ordered', date: 'Monday' },
    { name: 'Delivered', date: 'Tuesday' },
  ]);
  readonly layout = signal<AvTimelineLayout>('vertical');
  readonly align = signal<AvTimelineAlign>('alternate');
  selected = '';
}
describe('AvTimeline', () => {
  it('renders ordered events, typed templates and actions with no trailing connector', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('ol')?.getAttribute('aria-label')).toBe('History');
    expect(root.querySelectorAll('li')).toHaveLength(2);
    expect(root.querySelectorAll('.connector')).toHaveLength(1);
    expect(root.querySelector('li:last-child .connector')).toBeNull();
    expect(root.querySelector('.content')?.textContent).toContain('Ordered:0:true:false');
    expect(root.querySelector('li:last-child .content')?.textContent).toContain(
      'Delivered:1:false:true',
    );
    expect(root.querySelector('.opposite')?.textContent).toContain('Monday');
    expect(root.querySelector('.custom')?.textContent).toContain('1');
    root.querySelector<HTMLButtonElement>('button')!.click();
    expect(fixture.componentInstance.selected).toBe('Ordered');
  });
  it('updates orientation and alignment while preserving event order', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelectorAll('.flipped')).toHaveLength(1);
    fixture.componentInstance.layout.set('horizontal');
    fixture.componentInstance.align.set('top');
    await fixture.whenStable();
    expect(root.querySelector('ol.horizontal')).not.toBeNull();
    expect(root.querySelectorAll('.flipped')).toHaveLength(2);
    expect(root.querySelector('[role="region"]')?.getAttribute('tabindex')).toBe('0');
    expect(root.querySelector('li .content')?.textContent).toContain('Ordered');
  });
  it('updates the collection and renders the empty state', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    fixture.componentInstance.items.set([{ name: 'New event', date: 'Today' }]);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelectorAll('li')).toHaveLength(1);
    expect(root.querySelector('.content')?.textContent).toContain('New event:0:true:true');
    expect(root.querySelector('.connector')).toBeNull();
    fixture.componentInstance.items.set([]);
    await fixture.whenStable();
    expect(root.querySelector('ol')).toBeNull();
    expect(root.querySelector('[role="status"]')?.textContent).toContain('No events yet.');
  });
  it('renders primitive values and default markers without templates', async () => {
    const fixture = TestBed.createComponent(AvTimeline<string>);
    fixture.componentRef.setInput('value', ['Plan', 'Build']);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelectorAll('.dot')).toHaveLength(2);
    expect(root.querySelector('.content')?.textContent?.trim()).toBe('Plan');
  });
});
