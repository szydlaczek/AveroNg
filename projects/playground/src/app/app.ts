import { Component, signal } from '@angular/core';
import { AvFloatLabel, AvInput } from 'avero-ui';

@Component({
  imports: [AvInput, AvFloatLabel],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly disabled = signal(true);
}
