import { ChangeDetectionStrategy, Component, ViewEncapsulation } from '@angular/core';

/** Layout only; projected controls retain their native forms and keyboard behavior. */
@Component({
  selector: 'av-input-group',
  template: '<ng-content />',
  styleUrl: './input-group.scss',
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvInputGroup {}

/** Text, icons or independently labeled interactive controls beside an input. */
@Component({
  selector: 'av-input-group-addon',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvInputGroupAddon {}
