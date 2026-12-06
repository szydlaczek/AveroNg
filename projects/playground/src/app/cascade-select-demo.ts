import { Component } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvCascadeSelect } from 'avero-ui/cascade-select';

@Component({
  selector: 'app-cascade-select-demo',
  imports: [AvCascadeSelect, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './cascade-select-demo.html',
  styleUrls: ['./component-demo.scss', './cascade-select-demo.scss'],
})
export class CascadeSelectDemo {
  protected readonly countries = [
    {
      name: 'Poland',
      states: [
        {
          name: 'Mazovia',
          cities: [
            { cname: 'Warsaw', code: 'WAW' },
            { cname: 'Radom', code: 'RDO' },
          ],
        },
        {
          name: 'Lesser Poland',
          cities: [
            { cname: 'Kraków', code: 'KRK' },
            { cname: 'Tarnów', code: 'TAR', disabled: true },
          ],
        },
      ],
    },
    {
      name: 'Australia',
      states: [
        {
          name: 'New South Wales',
          cities: [
            { cname: 'Sydney', code: 'SYD' },
            { cname: 'Newcastle', code: 'NTL' },
          ],
        },
        { name: 'Victoria', cities: [{ cname: 'Melbourne', code: 'MEL' }] },
      ],
    },
    {
      name: 'Canada',
      states: [
        {
          name: 'Ontario',
          cities: [
            { cname: 'Toronto', code: 'YYZ' },
            { cname: 'Ottawa', code: 'YOW' },
          ],
        },
        { name: 'Quebec', cities: [{ cname: 'Montreal', code: 'YUL' }] },
      ],
    },
  ];
  protected city: { cname: string; code: string } | null = null;
  protected custom: { cname: string; code: string } | null = null;
  protected readonly destination = new FormControl<string | null>(null, Validators.required);
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected readonly example = `import { AvCascadeSelect } from 'avero-ui';
import { FormsModule } from '@angular/forms';

<av-cascade-select inputId="city" label="City"
  [options]="countries" optionLabel="cname" optionGroupLabel="name"
  [optionGroupChildren]="['states', 'cities']"
  [(ngModel)]="city" showClear />

countries = [{ name: 'Poland', states: [{ name: 'Mazovia',
  cities: [{ cname: 'Warsaw', code: 'WAW' }]
}]}];

// Add optionValue="code" to store only the city code.
// Without optionValue, the form stores the original city object.`;
}
