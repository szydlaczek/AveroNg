import { Component } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvInputOtp } from 'avero-ui/input-otp';
@Component({
  selector: 'app-input-otp-demo',
  imports: [AvInputOtp, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './input-otp-demo.html',
  styleUrls: ['./component-demo.scss', './input-otp-demo.scss'],
})
export class InputOtpDemo {
  protected basic: string | null = null;
  protected numeric: string | null = null;
  protected masked: string | null = null;
  protected completed = false;
  protected message = '';
  protected readonly code = new FormControl<string | null>(null, Validators.required);
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected submit(): void {
    this.code.markAsTouched();
    this.message = this.code.valid
      ? 'Code format accepted. This demo does not authenticate an account.'
      : '';
  }
  protected readonly example = `import { AvInputOtp } from 'avero-ui';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

<av-input-otp inputId="code" label="Verification code"
  [(ngModel)]="code" [length]="6" integerOnly />

<av-input-otp inputId="secret" label="Hidden code"
  [(ngModel)]="secret" mask />

<av-input-otp inputId="form-code" label="Verification code"
  [formControl]="control" [length]="6" integerOnly
  [separatorAfter]="3" required
  [invalid]="control.touched && control.invalid">
  <ng-template #separator>·</ng-template>
</av-input-otp>`;
}
