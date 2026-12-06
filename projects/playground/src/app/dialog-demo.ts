import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvDialog, AvDialogPosition } from 'avero-ui/dialog';
import { AvInput } from 'avero-ui/input';

@Component({
  selector: 'app-dialog-demo',
  imports: [RouterLink, FormsModule, AvButton, AvDialog, AvInput],
  templateUrl: './dialog-demo.html',
  styleUrls: ['./component-demo.scss', './dialog-demo.scss'],
})
export class DialogDemo {
  protected readonly basic = signal(false);
  protected readonly custom = signal(false);
  protected readonly positioned = signal(false);
  protected readonly expanded = signal(false);
  protected readonly long = signal(false);
  protected readonly nonmodal = signal(false);
  protected readonly welcomeVisible = signal(false);
  protected readonly position = signal<AvDialogPosition>('center');
  protected readonly positions: AvDialogPosition[] = [
    'topleft',
    'top',
    'topright',
    'left',
    'center',
    'right',
    'bottomleft',
    'bottom',
    'bottomright',
  ];
  protected readonly name = signal('Alex Morgan');
  protected readonly email = signal('alex@example.com');
  protected readonly draftName = signal('');
  protected readonly draftEmail = signal('');
  protected readonly notes = signal('Make room for your next great idea.');
  protected readonly status = signal('Your workspace is up to date.');
  protected readonly chapters = [
    [
      'Start with a purpose',
      'Great projects begin with a clear intention. Describe the problem, choose a meaningful outcome and give your team a shared point of reference.',
    ],
    [
      'Make room for exploration',
      'Collect ideas before narrowing the direction. Sketch alternatives, ask questions and keep the early work lightweight so everyone can contribute.',
    ],
    [
      'Build a shared language',
      'Use consistent names and reusable patterns. A shared vocabulary makes feedback easier to understand and decisions easier to remember.',
    ],
    [
      'Keep the work visible',
      'Share progress while there is still time to change it. Small reviews help a team learn together and keep the project moving in a useful direction.',
    ],
    [
      'Care for the details',
      'Review the experience on different screens and with a keyboard. Good defaults and clear labels make a product more comfortable for everyone.',
    ],
    [
      'Reflect and improve',
      'After a milestone, look back at what worked. Keep the useful habits, simplify the difficult parts and choose one improvement for the next chapter.',
    ],
  ];
  protected readonly snippet = `import { signal } from '@angular/core';
import { AvDialog, AvButton } from 'avero-ui';

// Add AvDialog and AvButton to your component imports.
readonly visible = signal(false);`;
  protected readonly markup = `<button avButton (click)="visible.set(true)"
  aria-controls="project-dialog" [attr.aria-expanded]="visible()">Open</button>
<av-dialog inputId="project-dialog" header="Project details"
  [(visible)]="visible" [modal]="true" [maximizable]="true"
  width="640px" [breakpoints]="{ '768px': '90vw' }">
  <p>Your content goes here.</p>
  <ng-template #footer let-close="close">
    <button avButton (click)="close()">Done</button>
  </ng-template>
</av-dialog>`;
  protected openProfile(): void {
    this.draftName.set(this.name());
    this.draftEmail.set(this.email());
    this.basic.set(true);
  }
  protected saveProfile(): void {
    this.name.set(this.draftName().trim());
    this.email.set(this.draftEmail().trim());
    this.basic.set(false);
    this.status.set('Profile saved in this demo.');
  }
  protected showPosition(position: AvDialogPosition): void {
    this.position.set(position);
    this.positioned.set(true);
  }
}
