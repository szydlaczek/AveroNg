import { Component, ElementRef, viewChild } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvFloatLabel, AvInput } from 'avero-ui/input';
import { AvIconField, AvInputIcon } from 'avero-ui/icon-field';
import { AvInputGroup, AvInputGroupAddon } from 'avero-ui/input-group';

@Component({
  selector: 'app-input-group-demo',
  imports: [
    AvInputGroup,
    AvInputGroupAddon,
    AvInput,
    AvButton,
    AvFloatLabel,
    AvIconField,
    AvInputIcon,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './input-group-demo.html',
  styleUrls: ['./component-demo.scss', './input-group-demo.scss'],
})
export class InputGroupDemo {
  protected noteText = '';
  private readonly noteInput = viewChild('note', { read: ElementRef<HTMLInputElement> });
  protected focusNote(): void {
    this.noteInput()?.nativeElement.focus();
  }
  protected username = '';
  protected query = '';
  protected result = '';
  protected enabled = true;
  protected channel = 'email';
  protected readonly price = new FormControl<number | null>(null, [
    Validators.required,
    Validators.min(0),
  ]);
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected search(): void {
    this.result = this.query.trim()
      ? `Search submitted: ${this.query.trim()}`
      : 'Enter a keyword first.';
  }
  protected readonly example = `import { AvInputGroup, AvInputGroupAddon, AvInput, AvButton } from 'avero-ui';

<label for="price">Price</label>
<av-input-group>
  <av-input-group-addon id="currency">USD</av-input-group-addon>
  <input avInput id="price" type="number" min="0"
    aria-describedby="currency" [formControl]="price" />
  <av-input-group-addon>.00</av-input-group-addon>
</av-input-group>

<label for="query">Search</label>
<av-input-group>
  <input avInput id="query" [(ngModel)]="query" />
  <button avButton type="button" (click)="search()">Search</button>
</av-input-group>`;
}
