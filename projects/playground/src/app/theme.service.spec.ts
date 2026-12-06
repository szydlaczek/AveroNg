import { Component, inject, PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeService } from './theme.service';

@Component({ template: '{{ theme.theme() }}' })
class ThemeHost {
  readonly theme = inject(ThemeService);
}

describe('ThemeService', () => {
  let media: {
    matches: boolean;
    addEventListener: ReturnType<typeof vi.fn>;
    removeEventListener: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
    media = {
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => media),
    );
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  async function setup() {
    const fixture = TestBed.createComponent(ThemeHost);
    await fixture.whenStable();
    return { fixture, service: fixture.componentInstance.theme };
  }

  function systemTheme(dark: boolean): void {
    media.matches = dark;
    const listener = media.addEventListener.mock.calls[0][1] as () => void;
    listener();
  }

  it('uses the system preference after rendering and follows changes until a choice is saved', async () => {
    media.matches = true;
    const { service } = await setup();
    expect(service.theme()).toBe('dark');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    systemTheme(false);
    expect(service.theme()).toBe('light');
    service.toggle();
    expect(localStorage.getItem('avero-ui-theme')).toBe('dark');
    systemTheme(false);
    expect(service.theme()).toBe('dark');
  });

  it('restores a valid saved choice and persists toggles in both directions', async () => {
    localStorage.setItem('avero-ui-theme', 'dark');
    const { service } = await setup();
    expect(service.theme()).toBe('dark');
    systemTheme(false);
    expect(service.theme()).toBe('dark');
    service.toggle();
    expect(service.theme()).toBe('light');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(localStorage.getItem('avero-ui-theme')).toBe('light');
    service.toggle();
    expect(service.theme()).toBe('dark');
    expect(localStorage.getItem('avero-ui-theme')).toBe('dark');
  });

  it('ignores malformed saved values and keeps working with blocked storage', async () => {
    localStorage.setItem('avero-ui-theme', 'invalid');
    media.matches = true;
    const { service } = await setup();
    expect(service.theme()).toBe('dark');
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Storage blocked', 'SecurityError');
    });
    expect(() => service.toggle()).not.toThrow();
    expect(service.theme()).toBe('light');
    systemTheme(true);
    expect(service.theme()).toBe('light');
  });

  it('falls back to the system theme when storage cannot be read', async () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Storage blocked', 'SecurityError');
    });
    media.matches = true;
    const { service } = await setup();
    expect(service.theme()).toBe('dark');
  });

  it('removes its media listener when the application is destroyed', async () => {
    await setup();
    const listener = media.addEventListener.mock.calls[0][1];
    TestBed.resetTestingModule();
    expect(media.removeEventListener).toHaveBeenCalledWith('change', listener);
  });

  it('keeps the SSR theme deterministic without accessing browser storage', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const storage = vi.spyOn(Storage.prototype, 'getItem');
    const { service } = await setup();
    service.toggle();
    expect(service.theme()).toBe('light');
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    expect(storage).not.toHaveBeenCalled();
    expect(window.matchMedia).not.toHaveBeenCalled();
  });
});
