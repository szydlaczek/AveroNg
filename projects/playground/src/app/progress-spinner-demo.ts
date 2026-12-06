import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvProgressSpinner } from 'avero-ui/progress-spinner';

@Component({
  selector: 'app-progress-spinner-demo',
  imports: [AvProgressSpinner, AvButton, RouterLink],
  templateUrl: './progress-spinner-demo.html',
  styleUrls: ['./component-demo.scss', './progress-spinner-demo.scss'],
})
export class ProgressSpinnerDemo {
  protected readonly loading = signal(false);
  protected readonly complete = signal(false);
  private timer?: ReturnType<typeof setTimeout>;
  constructor() { inject(DestroyRef).onDestroy(() => clearTimeout(this.timer)); }
  protected load(): void {
    if (this.loading()) return;
    this.complete.set(false);
    this.loading.set(true);
    this.timer = setTimeout(() => { this.loading.set(false); this.complete.set(true); }, 2500);
  }
  protected readonly example = `import { AvProgressSpinner } from 'avero-ui';

<av-progress-spinner ariaLabel="Loading" />
<av-progress-spinner strokeWidth="8" fill="transparent"
  animationDuration=".5s" style="width: 50px; height: 50px"
  aria-label="Loading results" />
<av-progress-spinner aria-labelledby="loading-label"
  style="--av-progress-spinner-color: #5b4cb7" />
<span id="loading-label">Preparing your workspace</span>`;
}
