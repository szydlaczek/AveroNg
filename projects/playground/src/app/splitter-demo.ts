import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvSplitter, AvSplitterPanel, AvSplitterResizeEvent } from 'avero-ui/splitter';
import { AvButton } from 'avero-ui/button';

@Component({
  selector: 'app-splitter-demo',
  imports: [RouterLink, AvSplitter, AvSplitterPanel, AvButton],
  templateUrl: './splitter-demo.html',
  styleUrls: ['./component-demo.scss', './splitter-demo.scss'],
})
export class SplitterDemo {
  protected readonly sizes = signal<readonly number[]>([30, 70]);
  protected readonly status = signal('Drag the handle to make room for your work.');
  protected readonly locked = signal(false);
  protected resized(event: AvSplitterResizeEvent): void {
    this.status.set(
      `Panel sizes: ${event.sizes.map((size) => Math.round(size) + '%').join(' / ')}`,
    );
  }
  protected readonly snippet = `<av-splitter inputId="workspace" style="height: 300px"
  [(panelSizes)]="sizes" [minSizes]="[15, 25]"
  [separatorLabels]="['Resize project navigation']"
  (onResizeEnd)="resized($event)">
  <ng-template avSplitterPanel>Navigation</ng-template>
  <ng-template avSplitterPanel>Workspace</ng-template>
</av-splitter>`;
}
