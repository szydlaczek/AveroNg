import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvFocusTrap } from 'avero-ui/focus-trap';

@Component({
  selector: 'app-focus-trap-demo',
  imports: [AvButton, AvFocusTrap, RouterLink],
  templateUrl: './focus-trap-demo.html',
  styleUrls: ['./component-demo.scss', './focus-trap-demo.scss'],
})
export class FocusTrapDemo {
  protected readonly enabled = signal(false);
  protected readonly extra = signal(false);
  protected readonly sections = ['Overview', 'Usage'];
  protected readonly usage = `import { AvFocusTrap } from 'avero-ui';

<div [avFocusTrap]="enabled" (keydown.escape)="enabled = false">
  <label>Name <input type="text" /></label>
  <label>Email <input type="email" /></label>
  <button type="button" (click)="enabled = false">Release focus</button>
</div>`;
  protected activate(input: HTMLInputElement): void {
    this.enabled.set(true);
    input.focus();
  }
}
