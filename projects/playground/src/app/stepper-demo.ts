import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvInput } from 'avero-ui/input';
import { AvStepper, AvStepList, AvStep, AvStepPanels, AvStepPanel, AvStepItem, AvStepValue } from 'avero-ui/stepper';

@Component({
  selector: 'app-stepper-demo',
  imports: [
    RouterLink,
    AvButton,
    AvInput,
    AvStepper,
    AvStepList,
    AvStep,
    AvStepPanels,
    AvStepPanel,
    AvStepItem,
  ],
  templateUrl: './stepper-demo.html',
  styleUrls: ['./component-demo.scss', './stepper-demo.scss'],
})
export class StepperDemo {
  protected readonly active = signal<AvStepValue | null>(1);
  protected readonly linearStep = signal<AvStepValue | null>(1);
  protected readonly name = signal('');
  protected readonly finished = signal(false);
  protected readonly stages = [
    {
      value: 1,
      label: 'Plan',
      title: 'Start with a clear direction',
      text: 'Define your goals and decide what success looks like.',
    },
    {
      value: 2,
      label: 'Create',
      title: 'Make room for your ideas',
      text: 'Bring the team together and turn your plan into something tangible.',
    },
    {
      value: 3,
      label: 'Review',
      title: 'Ready for the next chapter',
      text: 'Review the details with your team before sharing your work.',
    },
  ];
  protected readonly snippet = `<av-stepper inputId="setup" [(value)]="active" linear>
  <av-step-list>
    <av-step [value]="1">Account</av-step>
    <av-step [value]="2">Review</av-step>
  </av-step-list>
  <av-step-panels>
    <av-step-panel [value]="1">
      <ng-template #content let-next="activateCallback">
        <p>Account details</p>
        <button avButton (click)="next(2)">Next</button>
      </ng-template>
    </av-step-panel>
    <av-step-panel [value]="2">
      <ng-template #content let-next="activateCallback">
        <p>Review your account</p>
        <button avButton (click)="next(1)">Back</button>
      </ng-template>
    </av-step-panel>
  </av-step-panels>
</av-stepper>`;
}
