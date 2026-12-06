import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvBind, AvBindAttributes } from 'avero-ui/bind';
import { AvButton } from 'avero-ui/button';

@Component({
  selector: 'app-bind-demo',
  imports: [AvBind, AvButton, RouterLink],
  templateUrl: './bind-demo.html',
  styleUrls: ['./component-demo.scss', './bind-demo.scss'],
})
export class BindDemo {
  protected readonly active = signal(false);
  protected readonly cleared = signal(false);
  protected readonly disabled = signal(false);
  protected readonly count = signal(0);
  protected readonly boxBinding = computed<AvBindAttributes | null>(() =>
    this.cleared()
      ? null
      : {
          class: 'demo-box ' + (this.active() ? 'purple' : 'teal'),
          'aria-label': this.active() ? 'Purple box' : 'Teal box',
          'aria-pressed': this.active(),
          'data-color': this.active() ? 'purple' : 'teal',
          title: 'Click to change color',
        },
  );
  protected readonly sections = ['Overview', 'Dynamic', 'Boolean', 'Usage'];
  protected readonly basicCode = `<div [avBind]="{ 'aria-label': 'Static box', class: 'demo-box teal' }">Static</div>`;
  protected readonly usage = `import { AvBind, AvBindAttributes } from 'avero-ui';

attributes: AvBindAttributes = {
  'aria-label': 'Save changes',
  'data-action': 'save',
  disabled: false,
  title: 'Save'
};

<button [avBind]="attributes" (click)="save()">Save</button>`;
}
