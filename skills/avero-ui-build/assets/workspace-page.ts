import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AvButton } from 'avero-ui/button';
import { AvCard } from 'avero-ui/card';
import { AvCheckbox } from 'avero-ui/checkbox';
import { AvDialog } from 'avero-ui/dialog';
import { AvDropdown, type AvDropdownOption } from 'avero-ui/dropdown';
import { AvInput } from 'avero-ui/input';
import { AvTable, AvTableCell, type AvTableColumn } from 'avero-ui/table';
import { AvToast, AvToastService } from 'avero-ui/toast';

interface Member {
  id: number;
  name: string;
  email: string;
  role: string;
  active: boolean;
}

/** Adapt the in-memory store to the target application's persistence layer. */
@Component({
  selector: 'app-workspace-page',
  imports: [
    ReactiveFormsModule,
    AvButton,
    AvCard,
    AvCheckbox,
    AvDialog,
    AvDropdown,
    AvInput,
    AvTable,
    AvTableCell,
    AvToast,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './workspace-page.scss',
  template: `
    <div class="workspace-shell">
      <header class="workspace-header">
        <span class="brand">Workspace</span>
        <span class="preview-notice">In-memory preview</span>
      </header>
      <main>
        <div class="page-heading">
          <div>
            <p class="eyebrow">WORKSPACE</p>
            <h1>Team members</h1>
          </div>
          <button
            avButton
            (click)="openEditor()"
            aria-controls="member-editor"
            [attr.aria-expanded]="editorOpen()"
          >
            Add member
          </button>
        </div>
        <section class="summary-grid" aria-label="Team summary">
          <av-card header="Members" [headingLevel]="2"
            ><strong class="metric">{{ members().length }}</strong></av-card
          >
          <av-card header="Administrators" [headingLevel]="2"
            ><strong class="metric">{{ admins() }}</strong></av-card
          >
        </section>
        <section aria-labelledby="members-heading">
          <h2 id="members-heading">People</h2>
          <label class="search-label" for="member-search">Search name or email</label>
          <input
            avInput
            id="member-search"
            type="search"
            [value]="query()"
            (input)="updateQuery($event)"
          />
          <av-table
            [value]="filtered()"
            [columns]="columns"
            label="Team members"
            paginator
            [rows]="5"
            [trackBy]="trackMember"
            emptyMessage="No matching members."
          >
            <ng-template
              [avTableCell]="filtered()"
              let-member
              let-column="column"
              let-value="value"
            >
              @if (column.field === 'name') {
                <strong>{{ member.name }}</strong>
              } @else if (column.field === 'active') {
                {{ member.active ? 'Enabled' : 'Disabled' }}
              } @else {
                {{ value }}
              }
            </ng-template>
          </av-table>
        </section>
      </main>
    </div>
    <av-dialog
      inputId="member-editor"
      header="Add a member"
      [(visible)]="editorOpen"
      [modal]="true"
      width="480px"
      [breakpoints]="dialogBreakpoints"
    >
      <p>Members added here stay in this preview until the page is reloaded.</p>
      <form id="member-form" class="member-form" [formGroup]="form" (ngSubmit)="addMember()">
        <label for="member-name">Name</label>
        <input
          avInput
          id="member-name"
          formControlName="name"
          autocomplete="name"
          required
          data-default-focus
          aria-describedby="member-name-error"
          [attr.aria-invalid]="form.controls.name.touched && form.controls.name.invalid"
        />
        <p id="member-name-error" class="field-error" role="alert">
          @if (form.controls.name.touched && form.controls.name.invalid) {
            Enter a name.
          }
        </p>
        <label for="member-email">Email</label>
        <input
          avInput
          id="member-email"
          type="email"
          formControlName="email"
          autocomplete="email"
          required
          aria-describedby="member-email-error"
          [attr.aria-invalid]="form.controls.email.touched && form.controls.email.invalid"
        />
        <p id="member-email-error" class="field-error" role="alert">
          @if (form.controls.email.touched && form.controls.email.invalid) {
            Enter a valid email address.
          }
        </p>
        <av-dropdown inputId="member-role" label="Role" [options]="roles" formControlName="role" />
        <av-checkbox
          inputId="member-active"
          label="This member can access the workspace"
          formControlName="active"
        />
      </form>
      <ng-template #footer let-close="close">
        <button avButton variant="secondary" (click)="close()">Cancel</button>
        <button avButton type="submit" form="member-form">Add member</button>
      </ng-template>
    </av-dialog>
    <av-toast position="top-right" />
  `,
})
export class WorkspacePage {
  private readonly builder = inject(FormBuilder);
  private readonly toast = inject(AvToastService);
  private nextId = 3;
  readonly members = signal<Member[]>([
    { id: 1, name: 'Alex Morgan', email: 'alex@example.com', role: 'Admin', active: true },
    { id: 2, name: 'Jamie Chen', email: 'jamie@example.com', role: 'Member', active: true },
  ]);
  readonly query = signal('');
  readonly editorOpen = signal(false);
  readonly dialogBreakpoints = { '640px': '92vw' };
  readonly roles: AvDropdownOption<string>[] = [
    { label: 'Member', value: 'Member' },
    { label: 'Admin', value: 'Admin' },
  ];
  readonly columns: AvTableColumn<Member>[] = [
    { field: 'name', header: 'Name', sortable: true },
    { field: 'email', header: 'Email', sortable: true },
    { field: 'role', header: 'Role', sortable: true },
    { field: 'active', header: 'Access', sortable: true },
  ];
  readonly form = this.builder.nonNullable.group({
    name: ['', [Validators.required, Validators.pattern(/\S/)]],
    email: ['', [Validators.required, Validators.email]],
    role: ['Member', Validators.required],
    active: true,
  });
  readonly admins = computed(
    () => this.members().filter((member) => member.role === 'Admin').length,
  );
  readonly filtered = computed(() => {
    const query = this.query().trim().toLocaleLowerCase();
    return this.members().filter((member) =>
      `${member.name} ${member.email}`.toLocaleLowerCase().includes(query),
    );
  });
  readonly trackMember = (_index: number, member: Member) => member.id;

  updateQuery(event: Event): void {
    this.query.set((event.target as HTMLInputElement).value);
  }

  openEditor(): void {
    this.form.reset({ name: '', email: '', role: 'Member', active: true });
    this.editorOpen.set(true);
  }

  addMember(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    const { name, email, role, active } = this.form.getRawValue();
    this.members.update((members) => [
      ...members,
      { id: this.nextId++, name: name.trim(), email: email.trim(), role, active },
    ]);
    this.editorOpen.set(false);
    this.toast.add({
      severity: 'success',
      summary: 'Added to preview',
      detail: `${name.trim()} added${active ? '' : ' without workspace access'}. Changes are in memory.`,
    });
  }
}
