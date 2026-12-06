import { Component } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvInputMask } from 'avero-ui/input-mask';
@Component({
  selector: 'app-input-mask-demo',
  imports: [AvInputMask, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './input-mask-demo.html',
  styleUrls: ['./component-demo.scss', './input-mask-demo.scss'],
})
export class InputMaskDemo {
  protected date: string | null = null;
  protected phone: string | null = null;
  protected serial: string | null = null;
  protected optional: string | null = null;
  protected raw: string | null = null;
  protected completed = '';
  protected readonly code = new FormControl<string | null>(null, Validators.required);
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected readonly example = `import { AvInputMask } from 'avero-ui';
import { FormsModule } from '@angular/forms';

<av-input-mask inputId="phone" label="Phone"
  mask="(999) 999-9999" [(ngModel)]="phone" showClear />

<!-- 9 = digit, a = ASCII letter, * = letter or digit -->
<av-input-mask inputId="code" label="Serial"
  mask="a*-999-a999" [(ngModel)]="code" />

<!-- Everything after ? is optional. -->
<av-input-mask inputId="extension" label="Phone with extension"
  mask="(999) 999-9999? x9999" [(ngModel)]="phone" />

<!-- Store only entered characters, without formatting. -->
<av-input-mask inputId="raw" label="Phone"
  mask="999-999-999" unmask [(ngModel)]="raw" />`;
}
