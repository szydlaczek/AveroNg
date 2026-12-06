import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvProgressBar } from 'avero-ui/progress-bar';

@Component({
  selector: 'app-progress-bar-demo',
  imports: [AvProgressBar, AvButton, RouterLink],
  templateUrl: './progress-bar-demo.html',
  styleUrls: ['./component-demo.scss', './progress-bar-demo.scss'],
})
export class ProgressBarDemo {
  protected readonly value = signal(0);
  protected readonly running = signal(false);
  private timer?: ReturnType<typeof setInterval>;
  constructor() { inject(DestroyRef).onDestroy(() => clearInterval(this.timer)); }
  protected start(): void {
    if (this.running()) return;
    if (this.value() === 100) this.value.set(0);
    this.running.set(true);
    this.timer = setInterval(() => {
      this.value.update(value => Math.min(100, value + 5));
      if (this.value() === 100) this.pause();
    }, 400);
  }
  protected pause(): void { clearInterval(this.timer); this.running.set(false); }
  protected reset(): void { this.pause(); this.value.set(0); }
  protected readonly example = `import { AvProgressBar } from 'avero-ui';

<av-progress-bar [value]="50" aria-label="Upload progress" />
<av-progress-bar [value]="value()" aria-label="Export progress" />
<av-progress-bar [value]="50" aria-label="Items processed" aria-valuetext="50 of 100 items">
  <ng-template #content let-value>{{ value }}/100</ng-template>
</av-progress-bar>
<av-progress-bar mode="indeterminate" style="height: 6px" aria-label="Loading" />`;
}
