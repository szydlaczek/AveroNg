import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvAnimateOnScroll } from './animate-on-scroll';

@Component({
  imports: [AvAnimateOnScroll],
  template: `<div
    class="existing"
    avAnimateOnScroll
    [enterClass]="enter()"
    leaveClass="exit"
    [once]="once()"
    [disabled]="disabled()"
    [threshold]="threshold()"
    (onEnter)="enters = enters + 1"
    (onLeave)="leaves = leaves + 1"
  >
    Content
  </div>`,
})
class Host {
  enter = signal('enter extra existing');
  once = signal(false);
  disabled = signal(false);
  threshold = signal(0.25);
  enters = 0;
  leaves = 0;
}

describe('AvAnimateOnScroll', () => {
  let observers: MockObserver[];
  let reduced: boolean;
  let motionChanged: () => void;
  class MockObserver {
    disconnected = false;
    target!: Element;
    constructor(
      private callback: IntersectionObserverCallback,
      readonly options: IntersectionObserverInit,
    ) {
      observers.push(this);
    }
    observe(target: Element) {
      this.target = target;
    }
    disconnect() {
      this.disconnected = true;
    }
    emit(ratio: number) {
      this.callback(
        [
          {
            target: this.target,
            isIntersecting: ratio > 0,
            intersectionRatio: ratio,
          } as IntersectionObserverEntry,
        ],
        this as unknown as IntersectionObserver,
      );
    }
  }
  beforeEach(() => {
    observers = [];
    reduced = false;
    vi.stubGlobal('IntersectionObserver', MockObserver);
    vi.stubGlobal('matchMedia', () => ({
      get matches() {
        return reduced;
      },
      addEventListener: (_: string, callback: () => void) => {
        motionChanged = callback;
      },
      removeEventListener: vi.fn(),
    }));
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
  });
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return {
      fixture,
      host: fixture.componentInstance,
      element: fixture.nativeElement.querySelector('div') as HTMLElement,
      observer: observers.at(-1)!,
    };
  }
  it('applies multiple classes on threshold crossings without an initial leave event', async () => {
    const { fixture, host, element, observer } = await setup();
    observer.emit(0);
    observer.emit(0.1);
    expect(host.leaves).toBe(0);
    expect(host.enters).toBe(0);
    observer.emit(0.5);
    await fixture.whenStable();
    expect(element.classList.contains('enter')).toBe(true);
    expect(element.classList.contains('extra')).toBe(true);
    expect(host.enters).toBe(1);
    observer.emit(0.8);
    expect(host.enters).toBe(1);
    observer.emit(0.1);
    await fixture.whenStable();
    expect(element.classList.contains('enter')).toBe(false);
    expect(element.classList.contains('exit')).toBe(true);
    expect(host.leaves).toBe(1);
    observer.emit(0.7);
    expect(element.classList.contains('exit')).toBe(false);
    expect(host.enters).toBe(2);
  });
  it('disconnects after one entrance in once mode and ignores queued entries', async () => {
    const { fixture, host, element } = await setup();
    host.once.set(true);
    await fixture.whenStable();
    const observer = observers.at(-1)!;
    observer.emit(0.7);
    observer.emit(0);
    expect(observer.disconnected).toBe(true);
    expect(host.enters).toBe(1);
    expect(host.leaves).toBe(0);
    expect(element.classList.contains('enter')).toBe(true);
  });
  it('cleans owned classes on disable and destruction, preserving existing classes', async () => {
    const { fixture, host, element, observer } = await setup();
    observer.emit(1);
    host.disabled.set(true);
    await fixture.whenStable();
    expect(observer.disconnected).toBe(true);
    expect(element.className).toBe('existing');
    host.disabled.set(false);
    await fixture.whenStable();
    observers.at(-1)!.emit(1);
    fixture.destroy();
    expect(element.className).toBe('existing');
    expect(observers.at(-1)!.disconnected).toBe(true);
  });
  it('responds to reduced motion changes and leaves content available', async () => {
    const { fixture, element, observer } = await setup();
    observer.emit(1);
    reduced = true;
    motionChanged();
    await fixture.whenStable();
    expect(observer.disconnected).toBe(true);
    expect(element.className).toBe('existing');
    expect(element.textContent?.trim()).toBe('Content');
    reduced = false;
    motionChanged();
    await fixture.whenStable();
    expect(observers.at(-1)).not.toBe(observer);
  });
  it('falls back without IntersectionObserver and skips animation for initial reduced motion', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const { fixture, element } = await setup();
    expect(element.className).toBe('existing');
    fixture.destroy();
    vi.stubGlobal('IntersectionObserver', MockObserver);
    reduced = true;
    const second = await setup();
    expect(second.element.className).toBe('existing');
    expect(observers.every((observer) => observer.disconnected)).toBe(true);
  });
  it('restarts with new classes and normalized thresholds', async () => {
    const { fixture, host, element, observer } = await setup();
    observer.emit(1);
    host.enter.set('new-entry');
    host.threshold.set(5);
    await fixture.whenStable();
    expect(observer.disconnected).toBe(true);
    expect(element.className).toBe('existing');
    expect(observers.at(-1)!.options.threshold).toBe(1);
    observers.at(-1)!.emit(1);
    expect(element.classList.contains('new-entry')).toBe(true);
  });
});


