import { Component, computed, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvCheckbox } from 'avero-ui/checkbox';

@Component({
  selector: 'app-checkbox-demo',
  imports: [AvCheckbox, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './checkbox-demo.html',
  styleUrls: ['./component-demo.scss', './checkbox-demo.scss'],
})
export class CheckboxDemo {
  protected readonly remember = signal(false);
  protected readonly options = ['Email', 'SMS', 'Push'];
  protected readonly selected = signal<string[]>(['Email']);
  protected readonly allSelected = computed(() =>
    this.options.every((option) => this.selected().includes(option)),
  );
  protected readonly partiallySelected = computed(
    () => this.selected().length > 0 && !this.allSelected(),
  );
  protected selectAll(checked: boolean): void {
    this.selected.set(checked ? [...this.options] : []);
  }
  protected readonly accepted = new FormControl(false, {
    nonNullable: true,
    validators: [Validators.requiredTrue],
  });
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected readonly sections = [
    'Overview',
    'Group',
    'Indeterminate',
    'Sizes',
    'Forms',
    'Disabled',
    'Usage',
  ];
  protected readonly basicCode = '<av-checkbox label="Remember me" [(ngModel)]="remember" />';
  protected readonly groupCode =
    '<av-checkbox label="Email" [binary]="false"\n  value="Email" [(ngModel)]="channels" />';
  protected readonly usage =
    "import { AvCheckbox } from 'avero-ui';\nimport { FormsModule } from '@angular/forms';\n\n@Component({\n  imports: [AvCheckbox, FormsModule],\n})";
}
