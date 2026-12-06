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
    'npx @angular/cli@22 new my-app --standalone --routing --style=scss\ncd my-app\nnpm install <path-to-avero-ui.tgz>\nnpx ng serve';
  protected readonly install =
    '# In the Avero UI repository:\nnpm run build:lib\nnpm pack ./dist/avero-ui --pack-destination ./dist\n\n# In your application, use the generated tarball path:\nnpm install <path-to-avero-ui.tgz>';
  protected readonly example = `import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AvButton } from 'avero-ui/button';
import { AvInput } from 'avero-ui/input';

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
@use 'avero-ui/styles/theme';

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
