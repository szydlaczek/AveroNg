import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvKnob } from 'avero-ui/knob';

@Component({
  selector: 'app-knob-demo',
  imports: [AvKnob, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './knob-demo.html',
  styleUrls: ['./component-demo.scss', './switch-demo.scss'],
})
export class KnobDemo {
  protected readonly value = signal(60);
  protected readonly controlled = signal(40);
  protected readonly control = new FormControl(20, {
    nonNullable: true,
    validators: [Validators.min(30)],
  });
  protected readonly event = signal('Adjust the dial.');
  protected readonly sections = ['Overview', 'Range', 'Appearance', 'States', 'Forms', 'Usage'];
  protected readonly basicCode = '<av-knob ariaLabel="Volume" [(ngModel)]="value" />';
  protected readonly usage = `import { AvKnob } from 'avero-ui';
// Import FormsModule or ReactiveFormsModule alongside AvKnob.
<av-knob [formControl]="volume" [min]="0" [max]="100" [step]="5"
  valueTemplate="{value}%" [size]="150" [strokeWidth]="8" />`;
  protected adjust(delta: number): void {
    this.controlled.update((value) => Math.min(100, Math.max(0, value + delta)));
  }
}
