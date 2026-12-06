import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvInputNumber, AvInputNumberChangeEvent } from 'avero-ui/input-number';

@Component({
  selector: 'app-input-number-demo',
  imports: [AvInputNumber, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './input-number-demo.html',
  styleUrls: ['./component-demo.scss', './input-number-demo.scss'],
})
export class InputNumberDemo {
  protected readonly quantity = signal<number | null>(2);
  protected readonly amount = new FormControl<number | null>(12.5);
  protected readonly lastEvent = signal('No change event yet.');
  protected readonly sections = ['Overview', 'Decimals', 'States', 'Usage'];
  protected changed(event: AvInputNumberChangeEvent): void {
    this.lastEvent.set(`Value: ${event.value ?? 'empty'}`);
  }
  protected readonly code =
    '<av-input-number inputId="quantity" label="Quantity"\n  [(ngModel)]="quantity" [min]="0" [max]="10"\n  showButtons (onChange)="changed($event)" />';
  protected readonly decimalCode =
    '<av-input-number inputId="amount" label="Amount"\n  [formControl]="amount" [step]="0.25" [min]="0"\n  prefix="$" showButtons />';
}
