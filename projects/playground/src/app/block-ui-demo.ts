import { Component, DestroyRef, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvBlockUI } from 'avero-ui/block-ui';
import { AvButton } from 'avero-ui/button';
import { AvInput } from 'avero-ui/input';

@Component({
  selector: 'app-block-ui-demo',
  imports: [AvBlockUI, AvButton, AvInput, RouterLink],
  templateUrl: './block-ui-demo.html',
  styleUrls: ['./component-demo.scss', './block-ui-demo.scss'],
})
export class BlockUIDemo {
  protected readonly blockedPanel = signal(false);
  protected readonly blockedDocument = signal(false);
  protected readonly saved = signal(false);
  private timer?: ReturnType<typeof setTimeout>;
  constructor() { inject(DestroyRef).onDestroy(() => clearTimeout(this.timer)); }
  protected blockDocument() {
    this.blockedDocument.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.blockedDocument.set(false), 3000);
  }
  protected readonly example = `import { AvBlockUI } from 'avero-ui';

<section #panel>Content to block</section>
<av-block-ui [target]="panel" [blocked]="blockedPanel">
  <span>Processing…</span>
</av-block-ui>

<!-- No target blocks the whole document -->
<av-block-ui [blocked]="blockedDocument" ariaLabel="Saving changes">
  <span>Saving changes…</span>
</av-block-ui>`;
}
