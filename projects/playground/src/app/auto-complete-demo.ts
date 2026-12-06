import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvAutoComplete, AvAutoCompleteEvent } from 'avero-ui/auto-complete';
import { AvButton } from 'avero-ui/button';

@Component({
  selector: 'app-auto-complete-demo',
  imports: [AvAutoComplete, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './auto-complete-demo.html',
  styleUrls: ['./component-demo.scss', './auto-complete-demo.scss'],
})
export class AutoCompleteDemo {
  protected readonly countries = [
    { name: 'Australia', code: 'AU' }, { name: 'Brazil', code: 'BR' },
    { name: 'Canada', code: 'CA' }, { name: 'France', code: 'FR' },
    { name: 'Germany', code: 'DE' }, { name: 'Italy', code: 'IT' },
    { name: 'Japan', code: 'JP' }, { name: 'Poland', code: 'PL' },
    { name: 'Spain', code: 'ES' }, { name: 'United Kingdom', code: 'GB' },
    { name: 'United States', code: 'US' },
  ];
  protected readonly names = signal<string[]>([]);
  protected readonly matches = signal(this.countries);
  protected readonly multiMatches = signal(this.countries);
  protected readonly formMatches = signal(this.countries);
  protected basic: string | null = null;
  protected country: { name: string; code: string } | null = null;
  protected destinations: { name: string; code: string }[] = [];
  protected readonly requiredCountry = new FormControl<unknown>(null, Validators.required);
  protected searchNames(event: AvAutoCompleteEvent): void {
    this.names.set(this.countries.map(country => country.name).filter(name => name.toLowerCase().includes(event.query.toLowerCase())));
  }
  protected search(event: AvAutoCompleteEvent, target: 'single' | 'multiple' | 'form'): void {
    const result = this.countries.filter(country => country.name.toLowerCase().includes(event.query.toLowerCase()));
    (target === 'single' ? this.matches : target === 'multiple' ? this.multiMatches : this.formMatches).set(result);
  }
  protected readonly example = `import { AvAutoComplete, AvAutoCompleteEvent } from 'avero-ui';
import { FormsModule } from '@angular/forms';

<label for="country">Country</label>
<av-auto-complete inputId="country" [(ngModel)]="selectedCountry"
  [suggestions]="matches" (completeMethod)="search($event)"
  optionLabel="name" dropdown forceSelection showClear />

search(event: AvAutoCompleteEvent) {
  this.matches = this.countries.filter(country =>
    country.name.toLowerCase().includes(event.query.toLowerCase()));
}

<!-- Multiple mode uses an array as its form value -->
<av-auto-complete [(ngModel)]="destinations" multiple
  [suggestions]="matches" (completeMethod)="search($event)"
  optionLabel="name" dataKey="code" ariaLabel="Destinations" />`;
}
