import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvFloatLabel, AvInput } from 'avero-ui/input';
import { AvIconField, AvInputIcon } from 'avero-ui/icon-field';

@Component({
  selector: 'app-icon-field-demo',
  imports: [
    AvIconField,
    AvInputIcon,
    AvInput,
    AvFloatLabel,
    AvButton,
    FormsModule,
    ReactiveFormsModule,
    RouterLink,
    NgTemplateOutlet,
  ],
  templateUrl: './icon-field-demo.html',
  styleUrls: ['./component-demo.scss', './icon-field-demo.scss'],
})
export class IconFieldDemo {
  protected query = '';
  protected floating = '';
  protected readonly email = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.email],
  });
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected readonly example = `import { AvIconField, AvInputIcon, AvInput } from 'avero-ui';

<label for="search">Search</label>
<av-icon-field>
  <av-input-icon>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="2"><circle cx="10" cy="10" r="6" />
      <path d="m15 15 5 5" /></svg>
  </av-input-icon>
  <input avInput id="search" [(ngModel)]="query" />
</av-icon-field>

<!-- Put av-input-icon after the input for a trailing icon.
     Use both positions for two icons. -->
<av-float-label label="Search">
  <av-icon-field>
    <av-input-icon>⌕</av-input-icon>
    <input avInput placeholder=" " [(ngModel)]="query" />
  </av-icon-field>
</av-float-label>`;
}
