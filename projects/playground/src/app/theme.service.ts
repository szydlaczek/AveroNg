import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  DestroyRef,
  DOCUMENT,
  inject,
  Injectable,
  PLATFORM_ID,
  signal,
} from '@angular/core';

export type Theme = 'light' | 'dark';

const storageKey = 'avero-ui-theme';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly current = signal<Theme>('light');
  private initialized = false;
  private explicit = false;

  readonly theme = this.current.asReadonly();

  constructor() {
    // Keep the first Angular render identical to SSR; index.html applies colors before paint.
    afterNextRender(() => this.initialize());
  }

  toggle(): void {
    if (!this.browser) return;
    this.initialize();
    this.explicit = true;
    const theme = this.current() === 'dark' ? 'light' : 'dark';
    this.apply(theme);
    try {
      this.document.defaultView?.localStorage.setItem(storageKey, theme);
    } catch {
      // The selected theme still works when browser storage is unavailable.
    }
  }

  private initialize(): void {
    if (this.initialized || !this.browser) return;
    this.initialized = true;
    const view = this.document.defaultView;
    if (!view) return;
    let saved: string | null = null;
    try {
      saved = view.localStorage.getItem(storageKey);
    } catch {
      // Fall back to the system preference when storage is blocked.
    }
    const media = view.matchMedia?.('(prefers-color-scheme: dark)');
    this.explicit = saved === 'light' || saved === 'dark';
    this.apply(this.explicit ? (saved as Theme) : media?.matches ? 'dark' : 'light');
    if (media) {
      const update = () => {
        if (!this.explicit) this.apply(media.matches ? 'dark' : 'light');
      };
      media.addEventListener('change', update);
      this.destroyRef.onDestroy(() => media.removeEventListener('change', update));
    }
  }

  private apply(theme: Theme): void {
    this.document.documentElement.setAttribute('data-theme', theme);
    this.current.set(theme);
  }
}
