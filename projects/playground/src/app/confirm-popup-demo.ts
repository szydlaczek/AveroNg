import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvConfirmPopup } from 'avero-ui/confirm-popup';
import { AvConfirmationService } from 'avero-ui/confirm-dialog';

@Component({
  selector: 'app-confirm-popup-demo',
  imports: [RouterLink, AvButton, AvConfirmPopup],
  providers: [AvConfirmationService],
  templateUrl: './confirm-popup-demo.html',
  styleUrls: ['./component-demo.scss', './confirm-popup-demo.scss'],
})
export class ConfirmPopupDemo {
  private readonly confirmations = inject(AvConfirmationService);
  protected readonly status = signal('Choose an action to see a confirmation.');
  protected readonly snippet = `import { inject } from '@angular/core';
import { AvConfirmPopup, AvConfirmationService } from 'avero-ui';

// Import AvConfirmPopup and provide AvConfirmationService on your page.
private readonly confirmations = inject(AvConfirmationService);

save(event: Event) {
  this.confirmations.confirm({
    target: event.currentTarget as HTMLElement,
    message: 'Save your latest changes?',
    acceptLabel: 'Save',
    accept: () => this.saveChanges(),
  });
}`;
  protected readonly markup = `<av-confirm-popup />
<button avButton (click)="save($event)">Save changes</button>`;
  protected readonly templateSnippet = `<av-confirm-popup key="custom">
  <ng-template #content let-confirmation>
    <p>{{ confirmation.message }}</p>
  </ng-template>
</av-confirm-popup>

<av-confirm-popup key="headless">
  <ng-template #headless let-confirmation
    let-onAccept="onAccept" let-onReject="onReject">
    <p>{{ confirmation.message }}</p>
    <button avButton data-default-focus (click)="onReject()">Cancel</button>
    <button avButton (click)="onAccept()">Confirm</button>
  </ng-template>
</av-confirm-popup>`;

  protected confirm(event: Event, kind = 'save'): void {
    const deleting = kind === 'delete';
    this.confirmations.confirm({
      key: kind === 'template' || kind === 'headless' ? kind : undefined,
      target: event.currentTarget as HTMLElement,
      header: deleting ? 'Delete project' : 'Save changes',
      message: deleting
        ? 'Delete this project? This action cannot be undone.'
        : 'Save your latest changes to the workspace?',
      icon: deleting ? '!' : '✓',
      acceptLabel: deleting ? 'Delete' : 'Save',
      severity: deleting ? 'danger' : 'primary',
      accept: () =>
        this.status.set(deleting ? 'Project deleted in this demo.' : 'Changes saved in this demo.'),
      reject: (reason) =>
        this.status.set(
          reason === 'dismiss'
            ? 'Popup dismissed. No changes made.'
            : 'Action cancelled. No changes made.',
        ),
    });
  }
}
