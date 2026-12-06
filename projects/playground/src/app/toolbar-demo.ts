import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvToolbar, AvToolbarStart, AvToolbarCenter, AvToolbarEnd } from 'avero-ui/toolbar';
import { AvButton } from 'avero-ui/button';
import { AvInput } from 'avero-ui/input';

@Component({
  selector: 'app-toolbar-demo',
  imports: [
    RouterLink,
    AvToolbar,
    AvToolbarStart,
    AvToolbarCenter,
    AvToolbarEnd,
    AvButton,
    AvInput,
  ],
  templateUrl: './toolbar-demo.html',
  styleUrls: ['./component-demo.scss', './toolbar-demo.scss'],
})
export class ToolbarDemo {
  protected readonly query = signal('');
  protected readonly files = signal(['Brand guidelines', 'Homepage concept', 'Product roadmap']);
  protected readonly filtered = computed(() =>
    this.files().filter((file) => file.toLowerCase().includes(this.query().toLowerCase())),
  );
  protected readonly status = signal('Your workspace is up to date.');
  protected readonly bold = signal(false);
  protected readonly italic = signal(false);
  protected readonly saved = signal(false);
  protected readonly snippet = `<av-toolbar aria-label="Project actions">
  <ng-template avToolbarStart>
    <button avButton (click)="create()">New project</button>
  </ng-template>
  <ng-template avToolbarCenter>
    <input avInput aria-label="Search projects" />
  </ng-template>
  <ng-template avToolbarEnd>
    <button avButton variant="secondary" (click)="save()">Save</button>
  </ng-template>
</av-toolbar>`;
  protected create(): void {
    const name = `Untitled project ${this.files().length + 1}`;
    this.files.update((files) => [...files, name]);
    this.query.set('');
    this.status.set(`${name} created.`);
  }
}
