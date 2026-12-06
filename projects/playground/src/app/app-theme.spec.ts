import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './app';

describe('Playground theme control', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.unstubAllGlobals();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  async function setup() {
    TestBed.configureTestingModule({ imports: [App], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const toggle = root.querySelector<HTMLButtonElement>('.theme-toggle')!;
    return { fixture, toggle };
  }

  it('switches theme from the header and restores the choice when the application restarts', async () => {
    const first = await setup();
    expect(first.toggle.getAttribute('aria-label')).toBe('Dark mode');
    expect(first.toggle.getAttribute('aria-pressed')).toBe('false');
    first.toggle.click();
    await first.fixture.whenStable();
    expect(first.toggle.getAttribute('aria-pressed')).toBe('true');
    expect(first.toggle.textContent).toContain('Dark');
    expect(first.toggle.title).toBe('Switch to light mode');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem('avero-ui-theme')).toBe('dark');

    TestBed.resetTestingModule();
    const second = await setup();
    expect(second.toggle.getAttribute('aria-pressed')).toBe('true');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    second.toggle.click();
    await second.fixture.whenStable();
    expect(second.toggle.getAttribute('aria-pressed')).toBe('false');
    expect(second.toggle.textContent).toContain('Light');
    expect(second.toggle.title).toBe('Switch to dark mode');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('avero-ui-theme')).toBe('light');
  });
});
