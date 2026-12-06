import { JsonPipe } from '@angular/common';
import { Component } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvColorPicker, AvColorPickerHSB, AvColorPickerRGB } from 'avero-ui/color-picker';

@Component({
  selector: 'app-color-picker-demo',
  imports: [AvColorPicker, AvButton, FormsModule, ReactiveFormsModule, RouterLink, JsonPipe],
  templateUrl: './color-picker-demo.html',
  styleUrls: ['./component-demo.scss', './color-picker-demo.scss'],
})
export class ColorPickerDemo {
  protected color = '0f766e';
  protected inlineColor = '6366f1';
  protected rgb: AvColorPickerRGB = { r: 100, g: 102, b: 241 };
  protected hsb: AvColorPickerHSB = { h: 239, s: 59, b: 95 };
  protected readonly requiredColor = new FormControl<string | null>(null, Validators.required);
  protected readonly example = `import { AvColorPicker, AvColorPickerRGB } from 'avero-ui';
import { FormsModule } from '@angular/forms';

color = '0f766e';
rgb: AvColorPickerRGB = { r: 100, g: 102, b: 241 };

<av-color-picker inputId="brand" label="Brand color"
  [(ngModel)]="color" />

<av-color-picker inputId="palette" label="Palette"
  [(ngModel)]="color" inline />

<av-color-picker inputId="rgb" label="RGB color"
  [(ngModel)]="rgb" format="rgb" />`;
}
