import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvDivider } from 'avero-ui/divider';

@Component({
  selector: 'app-divider-demo',
  imports: [RouterLink, AvDivider],
  templateUrl: './divider-demo.html',
  styleUrls: ['./component-demo.scss', './divider-demo.scss'],
})
export class DividerDemo {
  protected readonly snippet = `import { AvDivider } from 'avero-ui';

<av-divider />
<av-divider type="dashed" align="left">Details</av-divider>
<av-divider type="dotted">OR</av-divider>

<!-- Place vertical dividers in a flex row with height or content. -->
<div style="display: flex; min-height: 160px">
  <p>First column</p>
  <av-divider layout="vertical" align="top">OR</av-divider>
  <p>Second column</p>
</div>`;
}
