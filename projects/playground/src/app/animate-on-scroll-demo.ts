import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvAnimateOnScroll } from 'avero-ui/animate-on-scroll';
import { AvButton } from 'avero-ui/button';

@Component({
  selector: 'app-animate-on-scroll-demo',
  imports: [AvAnimateOnScroll, AvButton, RouterLink],
  templateUrl: './animate-on-scroll-demo.html',
  styleUrls: ['./component-demo.scss', './animate-on-scroll-demo.scss'],
})
export class AnimateOnScrollDemo {
  protected readonly disabled = signal(false);
  protected readonly enters = signal(0);
  protected readonly leaves = signal(0);
  protected readonly cycle = signal(0);
  protected readonly cards = [
    {
      title: 'Individual',
      icon: '◉',
      text: 'A little motion to introduce a new idea.',
      animation: 'enter-left',
    },
    {
      title: 'Team',
      icon: '◎',
      text: 'Bring related content into view together.',
      animation: 'enter-up',
    },
    {
      title: 'Enterprise',
      icon: '▦',
      text: 'Keep the same rhythm across your interface.',
      animation: 'enter-right',
    },
  ];
  protected readonly example = `import { AvAnimateOnScroll } from 'avero-ui';

<div avAnimateOnScroll enterClass="fade-up" leaveClass="fade-out"
  [once]="false" [threshold]="0.15">
  Content appears as you scroll.
</div>

/* Define the animation classes in your own stylesheet. */
.fade-up { animation: reveal .6s ease-out both; }
.fade-out { animation: fade .2s ease-out both; }
@keyframes reveal {
  from { opacity: 0; transform: translateY(24px); }
  to { opacity: 1; transform: none; }
}
@keyframes fade { to { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  .fade-up, .fade-out { animation: none; }
}`;
}
