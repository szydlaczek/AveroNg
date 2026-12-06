import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvConfirmDialog, AvConfirmationService, AvConfirmDialogPosition } from 'avero-ui/confirm-dialog';

@Component({
  selector: 'app-confirm-dialog-demo',
  imports: [RouterLink, AvButton, AvConfirmDialog],
  providers: [AvConfirmationService],
  templateUrl: './confirm-dialog-demo.html',
  styleUrls: ['./component-demo.scss', './confirm-dialog-demo.scss'],
})
export class ConfirmDialogDemo {
  private readonly confirmations = inject(AvConfirmationService);
  protected readonly status = signal('Choose an action to open a confirmation.');
  protected readonly positions: AvConfirmDialogPosition[] = [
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
  protected readonly snippet = `import { AvConfirmDialog, AvConfirmationService } from 'avero-ui';

// Add AvConfirmDialog to imports and AvConfirmationService to providers.
private readonly confirmations = inject(AvConfirmationService);

save(event: Event) {
  this.confirmations.confirm({
    target: event.currentTarget as HTMLElement,
    header: 'Save changes?',
    message: 'Your changes will be saved to this workspace.',
    acceptLabel: 'Save',
    accept: () => this.saveChanges(),
  });
}`;
  protected readonly markup = `<av-confirm-dialog />
<button avButton (click)="save($event)">Save changes</button>`;
  protected readonly templateSnippet = `<av-confirm-dialog key="custom">
  <ng-template #message let-confirmation>
    <p>{{ confirmation.message }}</p>
  </ng-template>
</av-confirm-dialog>

<av-confirm-dialog key="headless">
  <ng-template #headless let-confirmation
    let-onAccept="onAccept" let-onReject="onReject">
    <h2>{{ confirmation.header }}</h2>
    <p>{{ confirmation.message }}</p>
    <button avButton (click)="onAccept()">Confirm</button>
    <button avButton variant="secondary" (click)="onReject()">Cancel</button>
  </ng-template>
</av-confirm-dialog>`;

  protected confirm(
    event: Event,
    kind = 'save',
    position: AvConfirmDialogPosition = 'center',
  ): void {
    const deleting = kind === 'delete';
    this.confirmations.confirm({
      key: kind === 'template' || kind === 'headless' ? kind : undefined,
      target: event.currentTarget as HTMLElement,
      header: deleting ? 'Delete project?' : 'Save your changes?',
      message: deleting
        ? 'This project will be permanently removed. This action cannot be undone.'
        : 'Your latest updates will be saved to the design workspace.',
      icon: deleting ? '!' : '✓',
      acceptLabel: deleting ? 'Delete project' : 'Save changes',
      rejectLabel: 'Cancel',
      severity: deleting ? 'danger' : 'primary',
      position,
      accept: () =>
        this.status.set(deleting ? 'Project deleted in this demo.' : 'Changes saved in this demo.'),
      reject: (reason) =>
        this.status.set(
          reason === 'dismiss'
            ? 'Dialog dismissed. No changes made.'
            : 'Action cancelled. No changes made.',
        ),
    });
  }
}
