import { Component } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvPassword } from 'avero-ui/password';

@Component({
  selector: 'app-password-demo',
  imports: [AvPassword, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './password-demo.html',
  styleUrls: ['./component-demo.scss', './password-demo.scss'],
})
export class PasswordDemo {
  protected basic = '';
  protected newPassword = '';
  protected readonly password = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.minLength(8)],
  });
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected readonly sections = ['Overview', 'Strength', 'Sizes', 'Forms', 'Disabled', 'Usage'];
  protected readonly basicCode =
    '<av-password inputId="password" label="Password"\n  [(ngModel)]="password" [feedback]="false" />';
  protected readonly formCode =
    '<av-password inputId="password" label="Password"\n  [formControl]="password" />';
  protected readonly usage =
    "import { AvPassword } from 'avero-ui';\nimport { FormsModule } from '@angular/forms';\n\n@Component({\n  imports: [AvPassword, FormsModule],\n})";
}
