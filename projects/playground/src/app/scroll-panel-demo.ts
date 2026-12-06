import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvScrollPanel } from 'avero-ui/scroll-panel';
import { AvButton } from 'avero-ui/button';

@Component({
  selector: 'app-scroll-panel-demo',
  imports: [RouterLink, AvScrollPanel, AvButton],
  templateUrl: './scroll-panel-demo.html',
  styleUrls: ['./component-demo.scss', './scroll-panel-demo.scss'],
})
export class ScrollPanelDemo {
  protected readonly notes = signal([
    'Define a clear direction',
    'Make space for exploration',
    'Build with your team',
    'Review the details',
    'Share what you learned',
  ]);
  protected readonly descriptions = [
    'Start with the people who will use your product. Understand their needs, write down the problem and agree on what a useful outcome looks like.',
    'Explore a few different approaches before choosing a direction. Sketch early, ask questions and give promising ideas time to develop.',
    'Bring design and engineering together. Small, frequent conversations help everyone understand the decisions behind the work.',
    'Test the experience with real content. Check the smaller screens, keyboard navigation and the details that make everyday tasks feel effortless.',
    'Capture the decisions and share your findings. A thoughtful handover gives the next person a clear place to start.',
  ];
  protected readonly columns = ['Discovery', 'Design', 'Development', 'Review', 'Launch'];
  protected readonly snippet = `<av-scroll-panel inputId="notes" ariaLabel="Project notes"
  style="width: 100%; height: 280px">
  <p>Your content goes here.</p>
</av-scroll-panel>`;
}
