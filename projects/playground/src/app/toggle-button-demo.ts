import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvToggleButton } from 'avero-ui/toggle-button';

@Component({
  selector: 'app-toggle-button-demo',
  imports: [AvToggleButton, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './toggle-button-demo.html',
  styleUrls: ['./component-demo.scss', './switch-demo.scss'],
  styles: [`.preview { gap: 16px; flex-wrap: wrap; align-items: center; }
    :host ::ng-deep .toggle-check::before { content: '✓'; }
    :host ::ng-deep .toggle-cross::before { content: '×'; }`],
})
export class ToggleButtonDemo {
  protected readonly enabled = signal(false);
  protected readonly locked = signal(false);
  protected readonly fullWidth = signal(false);
  protected readonly consent = new FormControl(false, { nonNullable: true, validators: [Validators.requiredTrue] });
  protected readonly submitted = signal(false);
  protected readonly sections = ['Overview', 'Customized', 'Sizes', 'Fluid', 'States', 'Forms', 'Usage'];
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected readonly basicCode = '<av-toggle-button [(ngModel)]="enabled"\n  onLabel="On" offLabel="Off" ariaLabel="Notifications" />';
  protected readonly usage = `import { AvToggleButton } from 'avero-ui';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

// Add AvToggleButton and the appropriate forms module to imports.
// Reactive forms:
<av-toggle-button [formControl]="consent"
  onLabel="Accept All" offLabel="Reject All"
  ariaLabel="Accept all terms" [invalid]="consent.invalid && consent.touched" />`;
}
