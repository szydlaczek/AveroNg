import { TestBed } from '@angular/core/testing';
import { AvToast } from './toast';
import { AvToastService } from './toast-service';

describe('AvToast', () => {
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });
  async function setup(key = '') {
    const fixture = TestBed.createComponent(AvToast);
    fixture.componentRef.setInput('key', key);
    await fixture.whenStable();
    return {
      fixture,
      service: TestBed.inject(AvToastService),
      cards: () => fixture.nativeElement.querySelectorAll('.card'),
    };
  }
  it('routes batches by key and clears only the selected channel', async () => {
    const a = await setup();
    const b = await setup('other');
    a.service.addAll([
      { summary: 'First', sticky: true },
      { summary: 'Second', sticky: true },
      { key: 'other', summary: 'Other', sticky: true },
    ]);
    a.fixture.detectChanges();
    b.fixture.detectChanges();
    expect(a.cards().length).toBe(2);
    expect(b.cards().length).toBe(1);
    expect(a.cards()[0].textContent).toContain('First');
    a.service.clear('');
    a.fixture.detectChanges();
    b.fixture.detectChanges();
    expect(a.cards().length).toBe(0);
    expect(b.cards().length).toBe(1);
    a.service.clear();
    b.fixture.detectChanges();
    expect(b.cards().length).toBe(0);
  });
  it('expires timed messages but keeps sticky messages and emits reasons', async () => {
    const s = await setup();
    vi.useFakeTimers();
    const closed = vi.fn();
    s.fixture.componentInstance.onClose.subscribe(closed);
    s.service.addAll([
      { summary: 'Timed', life: 1000 },
      { summary: 'Sticky', sticky: true },
    ]);
    s.fixture.detectChanges();
    vi.advanceTimersByTime(1000);
    s.fixture.detectChanges();
    expect(s.cards().length).toBe(1);
    expect(closed.mock.calls[0][0].reason).toBe('timeout');
    s.fixture.nativeElement.querySelector('button').click();
    s.fixture.detectChanges();
    expect(s.cards().length).toBe(0);
    expect(closed.mock.calls[1][0].reason).toBe('close');
  });
  it('requires both hover and focus to end before resuming the remaining time', async () => {
    const s = await setup();
    vi.useFakeTimers();
    s.service.add({ summary: 'Paused', life: 1000 });
    s.fixture.detectChanges();
    vi.advanceTimersByTime(400);
    const card = s.cards()[0] as HTMLElement;
    card.dispatchEvent(new Event('mouseenter'));
    card.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    vi.advanceTimersByTime(2000);
    card.dispatchEvent(new Event('mouseleave'));
    vi.advanceTimersByTime(2000);
    s.fixture.detectChanges();
    expect(s.cards().length).toBe(1);
    card.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }));
    vi.advanceTimersByTime(599);
    s.fixture.detectChanges();
    expect(s.cards().length).toBe(1);
    vi.advanceTimersByTime(1);
    s.fixture.detectChanges();
    expect(s.cards().length).toBe(0);
  });
  it('keeps focus on the caller when added and restores it after keyboard dismissal', async () => {
    const s = await setup();
    const trigger = document.createElement('button');
    document.body.append(trigger);
    trigger.focus();
    s.service.add({ summary: 'Saved', severity: 'success', sticky: true });
    await s.fixture.whenStable();
    expect(document.activeElement).toBe(trigger);
    const close = s.fixture.nativeElement.querySelector('button') as HTMLButtonElement;
    close.focus();
    close.click();
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });
  it('cleans up timers and subscriptions when the outlet is destroyed', async () => {
    const s = await setup();
    vi.useFakeTimers();
    const closed = vi.fn();
    s.fixture.componentInstance.onClose.subscribe(closed);
    s.service.add({ summary: 'Pending', life: 1000 });
    s.fixture.destroy();
    s.service.add({ summary: 'After destroy' });
    vi.advanceTimersByTime(6000);
    expect(closed).not.toHaveBeenCalled();
    expect(vi.getTimerCount()).toBe(0);
  });
});
