import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvInput } from 'avero-ui/input';
import { AvTooltip, AvTooltipPosition, AvTooltipOptions } from 'avero-ui/tooltip';

@Component({
  selector: 'app-tooltip-demo',
  imports: [RouterLink, AvButton, AvInput, AvTooltip],
  templateUrl: './tooltip-demo.html',
  styleUrls: ['./component-demo.scss', './tooltip-demo.scss'],
})
export class TooltipDemo {
  protected readonly positions: AvTooltipPosition[] = ['top', 'right', 'bottom', 'left'];
  protected readonly disabled = signal(false);
  protected readonly options: AvTooltipOptions = {
    tooltipPosition: 'top',
    showDelay: 500,
    hideDelay: 200,
    autoHide: false,
  };
  protected readonly snippet = `import { AvTooltip } from 'avero-ui';

// Add AvTooltip to your standalone component imports.`;
  protected readonly markup = `<button avButton avTooltip="Save your changes" tooltipPosition="top">
  Save
</button>
<input avInput avTooltip="Use your work email" tooltipEvent="focus"
  aria-label="Email" />`;
  protected readonly customMarkup = `<button avButton [avTooltip]="tip" [autoHide]="false">Project status</button>
<ng-template #tip>
  <strong>All changes saved</strong>
  <span>Your workspace is up to date.</span>
</ng-template>`;
}
