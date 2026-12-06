import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-installation',
  imports: [RouterLink],
  templateUrl: './installation.html',
  styleUrl: './component-demo.scss',
})
export class Installation {
  protected readonly sections = ['Requirements', 'New', 'Existing', 'Usage', 'Styles'];
  protected readonly newProject =
    'npx @angular/cli@22 new my-app --standalone --routing --style=scss\ncd my-app\nnpm install @gszydlo/avero-ui\nnpx ng serve';
  protected readonly install = 'npm install @gszydlo/avero-ui';
  protected readonly example = `import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AvButton, AvInput } from '@gszydlo/avero-ui';

@Component({
  selector: 'app-example',
  standalone: true,
  imports: [FormsModule, AvInput, AvButton],
  template: \`
    <label for="name">Name</label>
    <input avInput id="name" [(ngModel)]="name" />
    <button avButton (click)="name.set('')">Clear</button>
  \`,
})
export class Example {
  readonly name = signal('');
}`;
  protected readonly theme = `/* Optional: add the shared palette in styles.scss. */
@use '@gszydlo/avero-ui/styles/theme';

/* Set data-theme="dark" on <html> for the dark palette. */
/* document.documentElement.dataset.theme = 'dark'; */

/* Customize shared colors or individual components. */
:root {
  --av-primary: #0f766e;
  --av-input-radius: 8px;
}

/* Override a single field. */
.custom-input {
  --av-input-focus: #7c3aed;
}`;
}
