import { TestBed } from '@angular/core/testing';
import { AvChip } from './chip';

describe('AvChip', () => {
  it('removes once, emits the event and supports restoring visibility', async () => {
    const fixture = TestBed.createComponent(AvChip);
    fixture.componentRef.setInput('label', 'Travel');
    fixture.componentRef.setInput('removable', true);
    const events: Event[] = [];
    fixture.componentInstance.onRemove.subscribe(event => events.push(event));
    await fixture.whenStable();
    const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
    expect(button.type).toBe('button');
    expect(button.getAttribute('aria-label')).toBe('Remove Travel');
    button.click();
    button.click();
    await fixture.whenStable();
    expect(events.length).toBe(1);
    expect(fixture.componentInstance.visible()).toBe(false);
    expect(fixture.nativeElement.classList.contains('removed')).toBe(true);
    fixture.componentInstance.visible.set(true);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('button')).not.toBeNull();
  });

  it('supports deletion keys and excludes static chips from the tab order', async () => {
    const fixture = TestBed.createComponent(AvChip);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('button')).toBeNull();
    expect(fixture.nativeElement.hasAttribute('tabindex')).toBe(false);
    fixture.componentRef.setInput('removable', true);
    fixture.componentRef.setInput('removeAriaLabel', 'Remove category');
    for (const key of ['Backspace', 'Delete']) {
      fixture.componentInstance.visible.set(true);
      await fixture.whenStable();
      const button: HTMLButtonElement = fixture.nativeElement.querySelector('button');
      expect(button.getAttribute('aria-label')).toBe('Remove category');
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
      button.dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      expect(fixture.componentInstance.visible()).toBe(false);
    }
  });

  it('keeps the label on image failure and retries when the source changes', async () => {
    const fixture = TestBed.createComponent(AvChip);
    fixture.componentRef.setInput('label', 'Amy');
    fixture.componentRef.setInput('image', 'missing.png');
    const errors: Event[] = [];
    fixture.componentInstance.onImageError.subscribe(event => errors.push(event));
    await fixture.whenStable();
    fixture.nativeElement.querySelector('img').dispatchEvent(new Event('error'));
    await fixture.whenStable();
    expect(errors.length).toBe(1);
    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Amy');
    fixture.componentRef.setInput('image', 'new.png');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('img').getAttribute('src')).toBe('new.png');
  });
});
