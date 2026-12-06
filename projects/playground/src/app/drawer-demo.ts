import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvDrawer, AvDrawerPosition } from 'avero-ui/drawer';

@Component({
  selector: 'app-drawer-demo',
  imports: [RouterLink, AvButton, AvDrawer],
  templateUrl: './drawer-demo.html',
  styleUrls: ['./component-demo.scss', './drawer-demo.scss'],
})
export class DrawerDemo {
  protected readonly basic = signal(false);
  protected readonly positioned = signal(false);
  protected readonly sized = signal(false);
  protected readonly full = signal(false);
  protected readonly custom = signal(false);
  protected readonly welcomeVisible = signal(false);
  protected readonly nonmodal = signal(false);
  protected readonly position = signal<AvDrawerPosition>('left');
  protected readonly positions: AvDrawerPosition[] = ['left', 'right', 'top', 'bottom'];
  protected readonly status = signal('Ready when you are.');
  protected readonly chapters = [
    'A shared purpose',
    'Room to explore',
    'Thoughtful details',
    'Next steps',
  ];
  protected readonly snippet = `import { signal } from '@angular/core';
import { AvDrawer, AvButton } from 'avero-ui';

// Add AvDrawer and AvButton to your component imports.
readonly visible = signal(false);`;
  protected readonly markup = `<button avButton (click)="visible.set(true)"
  aria-controls="workspace-drawer" [attr.aria-expanded]="visible()">Open</button>
<av-drawer inputId="workspace-drawer" header="Workspace"
  [(visible)]="visible" position="right" width="480px"
  [breakpoints]="{ '640px': '100vw' }">
  <p>Your content goes here.</p>
  <ng-template #footer let-close="close">
    <button avButton (click)="close()">Done</button>
  </ng-template>
</av-drawer>`;

  protected showPosition(position: AvDrawerPosition): void {
    this.position.set(position);
    this.positioned.set(true);
  }
}
