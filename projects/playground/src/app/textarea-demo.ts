import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvFloatLabel } from 'avero-ui/input';
import { AvTextarea } from 'avero-ui/textarea';

@Component({
  selector: 'app-textarea-demo',
  imports: [AvTextarea, AvFloatLabel, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './textarea-demo.html',
  styleUrls: ['./component-demo.scss', './textarea-demo.scss'],
})
export class TextareaDemo {
  protected readonly message = signal('');
  protected readonly notes = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required],
  });
  protected readonly sections = ['Overview', 'Autoresize', 'Forms', 'States', 'Usage'];
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected readonly basicCode =
    '<textarea avTextarea rows="4" aria-label="Message"\n  [(ngModel)]="message" maxlength="200"></textarea>';
  protected readonly resizeCode =
    '<textarea avTextarea autoResize rows="3"\n  [formControl]="notes" aria-label="Notes"></textarea>';
  protected readonly usage =
    "import { AvTextarea, AvFloatLabel } from 'avero-ui';\n\n// Use native input, change and blur events.\n// Import FormsModule or ReactiveFormsModule for form bindings.";
  protected fill(): void {
    this.notes.setValue(
      Array.from({ length: 8 }, (_, i) => `Note ${i + 1}: add details here.`).join('\n'),
    );
  }
}
