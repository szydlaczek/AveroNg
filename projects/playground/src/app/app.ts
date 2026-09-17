import { Component, signal } from '@angular/core';
import { AvInput } from 'avero-ui';

@Component({
  imports: [AvInput],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly disabled = signal(true);
}
