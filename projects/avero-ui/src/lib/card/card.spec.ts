import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvCard, AvCardHeader, AvCardTitle, AvCardSubtitle, AvCardFooter } from './card';

@Component({
  imports: [AvCard, AvCardHeader, AvCardTitle, AvCardSubtitle, AvCardFooter],
  template: `<av-card
    header="Fallback title"
    subHeader="Fallback subtitle"
    role="region"
    aria-label="Project"
    [headingLevel]="2"
  >
    @if (custom()) {
      <ng-template avCardHeader><div class="cover">Cover</div></ng-template>
      <ng-template avCardTitle>Custom title</ng-template>
      <ng-template avCardSubtitle>Custom subtitle</ng-template>
      <ng-template avCardFooter
        ><button (click)="saved.set(!saved())">
          {{ saved() ? 'Saved' : 'Save' }}
        </button></ng-template
      >
    }
    <input aria-label="Note" />
    <av-card header="Nested"><ng-template avCardFooter>Nested footer</ng-template></av-card>
  </av-card>`,
})
class Host {
  readonly custom = signal(true);
  readonly saved = signal(false);
}

describe('AvCard', () => {
  it('renders text inputs without adding interactive semantics or unused slots', async () => {
    const fixture = TestBed.createComponent(AvCard);
    fixture.componentRef.setInput('header', 'Simple card');
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('[role="heading"]')!.textContent).toContain('Simple card');
    expect(root.querySelector('[role="heading"]')!.getAttribute('aria-level')).toBe('3');
    expect(root.hasAttribute('role')).toBe(false);
    expect(root.hasAttribute('tabindex')).toBe(false);
    expect(root.querySelector('.header, .subtitle, .footer')).toBeNull();
    fixture.componentRef.setInput('header', '');
    await fixture.whenStable();
    expect(root.querySelector('.caption')).toBeNull();
  });
  it('renders custom slots once and lets footer actions update their owning component', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const card: HTMLElement = fixture.nativeElement.querySelector('av-card');
    expect(card.getAttribute('aria-label')).toBe('Project');
    expect(card.querySelectorAll('.cover')).toHaveLength(1);
    expect(card.querySelector('.title')!.textContent).toContain('Custom title');
    expect(card.querySelector('.title')!.textContent).not.toContain('Fallback');
    expect(card.querySelector('.title')!.getAttribute('aria-level')).toBe('2');
    expect(card.querySelector('.subtitle')!.textContent).toContain('Custom subtitle');
    card.querySelector<HTMLButtonElement>('button')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.saved()).toBe(true);
    expect(card.querySelector('button')!.textContent?.trim()).toBe('Saved');
  });
  it('falls back after template removal without recreating projected content or taking nested slots', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const card: HTMLElement = fixture.nativeElement.querySelector('av-card');
    const input = card.querySelector<HTMLInputElement>('input')!;
    input.value = 'Keep my draft';
    fixture.componentInstance.custom.set(false);
    await fixture.whenStable();
    expect(card.querySelector('.title')!.textContent).toContain('Fallback title');
    expect(card.querySelector('.subtitle')!.textContent).toContain('Fallback subtitle');
    expect(card.querySelector(':scope > .body > .footer')).toBeNull();
    expect(card.querySelector('.cover')).toBeNull();
    expect(card.querySelector('input')).toBe(input);
    expect(input.value).toBe('Keep my draft');
    expect(card.querySelectorAll('.footer')).toHaveLength(1);
  });
});
