import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvVirtualScroller, AvVirtualScrollerItem, AvVirtualScrollerRange } from 'avero-ui/virtual-scroller';

@Component({
  selector: 'app-virtual-scroller-demo',
  imports: [RouterLink, AvButton, AvVirtualScroller, AvVirtualScrollerItem],
  templateUrl: './virtual-scroller-demo.html',
  styleUrls: ['./component-demo.scss', './virtual-scroller-demo.scss'],
})
export class VirtualScrollerDemo {
  protected readonly items = Array.from({ length: 10000 }, (_, index) => ({
    id: index + 1,
    name: `Project ${String(index + 1).padStart(5, '0')}`,
    status: index % 3 === 0 ? 'In progress' : 'Completed',
  }));
  protected readonly range = signal<AvVirtualScrollerRange>({ first: 0, last: 0 });
  protected readonly remote = signal<readonly (string | undefined)[]>([]);
  protected readonly loading = signal(false);
  private timer?: ReturnType<typeof setTimeout>;
  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }
  protected load(range: AvVirtualScrollerRange): void {
    clearTimeout(this.timer);
    if (
      Array.from(
        { length: range.last - range.first },
        (_, i) => this.remote()[range.first + i],
      ).every((item) => item !== undefined)
    ) {
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.timer = setTimeout(() => {
      const items = [...this.remote()];
      for (let i = range.first; i < range.last; i++) items[i] = `Remote record ${i + 1}`;
      this.remote.set(items);
      this.loading.set(false);
    }, 350);
  }
  protected readonly example = `<av-virtual-scroller [items]="projects" [itemSize]="48" scrollHeight="320px">
  <ng-template [avVirtualScrollerItem]="projects" let-project let-index="index">
    <div class="row">{{ index + 1 }}. {{ project?.name }}</div>
  </ng-template>
</av-virtual-scroller>`;
}
