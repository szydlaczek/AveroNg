import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvSwitch, AvSwitchChangeEvent } from 'avero-ui/switch';

@Component({
  selector: 'app-switch-demo',
  imports: [AvSwitch, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './switch-demo.html',
  styleUrls: ['./component-demo.scss', './switch-demo.scss'],
})
export class SwitchDemo {
  protected readonly notifications = signal(false);
  protected readonly updates = new FormControl(true, { nonNullable: true });
  protected readonly requiredSetting = new FormControl(false, {
    nonNullable: true,
    validators: [Validators.requiredTrue],
  });
  protected readonly lastEvent = signal('No change event yet.');
  protected changed(event: AvSwitchChangeEvent): void {
    this.lastEvent.set(event.checked ? 'Notifications enabled.' : 'Notifications disabled.');
  }
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected readonly sections = ['Overview', 'Sizes', 'Forms', 'States', 'Usage'];
  protected readonly basicCode =
    '<av-switch label="Email notifications"\n  [(ngModel)]="notifications" (onChange)="changed($event)" />';
  protected readonly usage =
    "import { AvSwitch, AvSwitchChangeEvent } from 'avero-ui';\n\nchanged(event: AvSwitchChangeEvent): void {\n  this.notificationsEnabled = event.checked;\n}";
}
