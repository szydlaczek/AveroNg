import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { AvButton } from 'avero-ui/button';
import { AvInputNumber } from 'avero-ui/input-number';
import { AvSlider, AvSliderChangeEvent } from 'avero-ui/slider';
@Component({
  selector: 'app-slider-demo',
  imports: [AvSlider, AvInputNumber, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './slider-demo.html',
  styleUrls: ['./component-demo.scss', './slider-demo.scss'],
})
export class SliderDemo {
  protected readonly volume = signal(40);
  protected readonly amount = new FormControl(25, { nonNullable: true });
  protected readonly amountValue = toSignal(this.amount.valueChanges, {
    initialValue: this.amount.value,
  });
  protected readonly lastChange = signal('No change yet.');
  protected readonly lastEnd = signal('No committed value yet.');
  protected readonly sections = ['Overview', 'Forms', 'Step', 'Disabled', 'Usage'];
  protected changed(event: AvSliderChangeEvent): void {
    this.lastChange.set(`Value: ${event.value}`);
  }
  protected ended(event: AvSliderChangeEvent): void {
    this.lastEnd.set(`Committed: ${event.value}`);
  }
  protected readonly code =
    '<av-slider inputId="volume" label="Volume"\n  [(ngModel)]="volume" (onChange)="changed($event)"\n  (onSlideEnd)="ended($event)" />';
  protected readonly formCode =
    '// Component: amountValue = toSignal(amount.valueChanges,\n//   { initialValue: amount.value });\n\n<av-slider inputId="amount-slider" label="Amount"\n  [formControl]="amount" [min]="0" [max]="100" />\n<av-input-number inputId="amount" label="Exact amount"\n  [ngModel]="amountValue()"\n  (ngModelChange)="amount.setValue($event ?? 0)"\n  [disabled]="amount.disabled" [min]="0" [max]="100" />';
}
