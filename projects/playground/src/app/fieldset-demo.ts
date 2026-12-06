import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvFieldset, AvFieldsetHeader } from 'avero-ui/fieldset';
import { AvButton } from 'avero-ui/button';
import { AvInput } from 'avero-ui/input';

@Component({
  selector: 'app-fieldset-demo',
  imports: [RouterLink, AvFieldset, AvFieldsetHeader, AvButton, AvInput],
  templateUrl: './fieldset-demo.html',
  styleUrls: ['./component-demo.scss', './fieldset-demo.scss'],
})
export class FieldsetDemo {
  protected readonly collapsed = signal(false);
  protected readonly locked = signal(false);
  protected readonly snippet = `<av-fieldset inputId="details" legend="Project details"
  toggleable [(collapsed)]="collapsed">
  <label for="project-name">Project name</label>
  <input avInput id="project-name" />
</av-fieldset>`;
}
