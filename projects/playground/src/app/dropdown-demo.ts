import { Component, signal } from '@angular/core';
import { FormsModule, ReactiveFormsModule, FormControl, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvDropdown, AvDropdownOption } from 'avero-ui/dropdown';

@Component({
  selector: 'app-dropdown-demo',
  imports: [AvDropdown, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './dropdown-demo.html',
  styleUrls: ['./component-demo.scss', './dropdown-demo.scss'],
})
export class DropdownDemo {
  protected readonly selectionEvent = signal('No selection event yet.');
  protected onCitySelected(option: AvDropdownOption | null): void {
    this.selectionEvent.set(option ? `Selected: ${option.label} (${String(option.value)})` : 'Selection cleared.');
  }
  protected readonly city = signal<string | null>(null);
  protected readonly destination = signal<string | null>('london');
  protected readonly home = new FormControl<string | null>(null, Validators.required);
  protected readonly cities: AvDropdownOption<string>[] = [
    { label: 'Warsaw', value: 'warsaw' },
    { label: 'London', value: 'london' },
    { label: 'Berlin', value: 'berlin' },
    { label: 'Paris', value: 'paris' },
    { label: 'Rome (unavailable)', value: 'rome', disabled: true },
    { label: 'Stockholm', value: 'stockholm' },
    { label: 'Amsterdam', value: 'amsterdam' },
    { label: 'Lisbon', value: 'lisbon' },
  ];
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected readonly sections = ['Overview', 'Filter', 'Sizes', 'Forms', 'Disabled', 'Usage'];
  protected readonly basicCode =
    '<av-dropdown inputId="city" label="City"\n  [options]="cities" [(ngModel)]="city" />';
  protected readonly filterCode =
    '<av-dropdown inputId="destination" label="Destination"\n  [options]="cities" [(ngModel)]="destination" filter showClear\n  (onSelectedElement)="onCitySelected($event)" />';
  protected readonly usage =
    "import { AvDropdown, AvDropdownOption } from 'avero-ui';\n\nconst cities: AvDropdownOption<string>[] = [\n  { label: 'Warsaw', value: 'warsaw' },\n  { label: 'London', value: 'london' },\n];";
}
