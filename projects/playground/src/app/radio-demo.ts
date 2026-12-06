import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvRadio } from 'avero-ui/radio';

@Component({
  selector: 'app-radio-demo',
  imports: [AvRadio, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './radio-demo.html',
  styleUrls: ['./component-demo.scss', './radio-demo.scss'],
})
export class RadioDemo {
  protected readonly delivery = signal('standard');
  protected readonly plan = new FormControl<string | null>(null, Validators.required);
  protected readonly lastEvent = signal('No change event yet.');
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected readonly sections = ['Overview', 'Forms', 'States', 'Usage'];
  protected readonly code = `<label>
  <input avRadio type="radio" name="delivery" value="standard"
    [(ngModel)]="delivery" (change)="changed($event)" />
  Standard
</label>
<label>
  <input avRadio type="radio" name="delivery" value="express"
    [(ngModel)]="delivery" (change)="changed($event)" />
  Express
</label>`;
  protected changed(event: Event): void {
    this.lastEvent.set(`Selected: ${(event.target as HTMLInputElement).value}`);
  }
}
