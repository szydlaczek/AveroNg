import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvClassNames, AvClassValue } from 'avero-ui/class-names';

@Component({
  selector: 'app-class-names-demo',
  imports: [AvClassNames, AvButton, RouterLink],
  templateUrl: './class-names-demo.html',
  styleUrls: ['./component-demo.scss', './class-names-demo.scss'],
})
export class ClassNamesDemo {
  protected readonly active = signal(false);
  protected readonly nestedActive = signal(false);
  protected readonly cleared = signal(false);
  protected readonly nested = computed<AvClassValue>(() =>
    this.cleared()
      ? null
      : [
          'tile',
          ['rounded', ['emphasis', { 'purple light-text': this.nestedActive() }]],
          { outlined: !this.nestedActive() },
          false,
          null,
        ],
  );
  protected readonly sections = ['Overview', 'Combined', 'Nested', 'Usage'];
  protected readonly basicCode = `<div avClass="tile teal light-text">String</div>
<div [avClass]="['tile', 'teal light-text', 'rounded']">Array</div>`;
  protected readonly combinedCode = `<button class="tile" [avClass]="[
  'rounded', ['emphasis'],
  { 'teal light-text': active(), outlined: !active() }
]" (click)="active.set(!active())">Toggle</button>`;
  protected readonly usage = `import { AvClassNames, AvClassValue } from 'avero-ui';

classes: AvClassValue = [
  'tile rounded',
  ['emphasis', ['teal light-text']],
  { 'selected outlined': true, hidden: false },
  null
];

<div class="base" [avClass]="classes">Content</div>`;
}
