import { Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvCalendar } from 'avero-ui/calendar';

@Component({
  selector: 'app-calendar-demo',
  imports: [AvCalendar, AvButton, FormsModule, ReactiveFormsModule, RouterLink],
  templateUrl: './calendar-demo.html',
  styleUrls: ['./component-demo.scss', './calendar-demo.scss'],
})
export class CalendarDemo {
  protected readonly date = signal<Date | null>(null);
  protected readonly booking = new FormControl<Date | null>(null);
  protected readonly minimum = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  protected readonly maximum = new Date(new Date().getFullYear(), new Date().getMonth() + 2, 0);
  protected readonly lastEvent = signal('No date selected yet.');
  protected readonly sections = ['Overview', 'Forms', 'States', 'Usage'];
  protected selected(date: Date | null): void {
    this.lastEvent.set(
      date ? `Selected: ${date.toLocaleDateString('en-GB')}` : 'Selection cleared.',
    );
  }
  protected readonly basicCode =
    '<av-calendar inputId="appointment" label="Appointment date"\n  [(ngModel)]="date" (onSelect)="selected($event)" />';
  protected readonly usage =
    "import { AvCalendar } from 'avero-ui';\n\nreadonly date = new FormControl<Date | null>(null);\n\nselected(date: Date | null): void {\n  console.log(date);\n}";
}
