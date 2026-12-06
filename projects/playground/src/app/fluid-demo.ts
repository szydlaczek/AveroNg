import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvFluid } from 'avero-ui/fluid';
import { AvInput } from 'avero-ui/input';
import { AvInputNumber } from 'avero-ui/input-number';
import { AvTextarea } from 'avero-ui/textarea';
import { AvToggleButton } from 'avero-ui/toggle-button';

@Component({
  selector: 'app-fluid-demo',
  imports: [
    AvFluid,
    AvInput,
    AvInputNumber,
    AvTextarea,
    AvToggleButton,
    AvButton,
    FormsModule,
    RouterLink,
  ],
  templateUrl: './fluid-demo.html',
  styleUrls: ['./component-demo.scss', './fluid-demo.scss'],
})
export class FluidDemo {
  protected readonly enabled = signal(true);
  protected readonly sections = ['Overview', 'Container', 'Usage'];
  protected readonly usage = `import { AvFluid, AvInput } from 'avero-ui';

<av-fluid>
  <div class="grid">
    <input avInput aria-label="Full width" />
    <input avInput [fluid]="false" aria-label="Natural width" />
  </div>
</av-fluid>

<input avInput fluid aria-label="Standalone full width" />`;
}
