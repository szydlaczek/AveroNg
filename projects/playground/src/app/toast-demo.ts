import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvToast, AvToastService, AvToastPosition } from 'avero-ui/toast';
import { AvMessageSeverity } from 'avero-ui/message';
@Component({
  selector: 'app-toast-demo',
  imports: [RouterLink, AvButton, AvToast],
  providers: [AvToastService],
  templateUrl: './toast-demo.html',
  styleUrls: ['./component-demo.scss', './toast-demo.scss'],
})
export class ToastDemo {
  protected readonly service = inject(AvToastService);
  protected readonly position = signal<AvToastPosition>('top-right');
  protected readonly positions: AvToastPosition[] = [
    'top-left',
    'top-center',
    'top-right',
    'bottom-left',
    'bottom-center',
    'bottom-right',
    'center',
  ];
  protected readonly severities: AvMessageSeverity[] = [
    'success',
    'info',
    'warn',
    'error',
    'secondary',
    'contrast',
  ];
  protected readonly result = signal('');
  protected show(severity: AvMessageSeverity = 'info', sticky = false): void {
    this.service.add({
      severity,
      summary: severity[0].toUpperCase() + severity.slice(1),
      detail: 'Your workspace notification. Hover or focus to pause the timer.',
      sticky,
    });
  }
  protected at(position: AvToastPosition): void {
    this.service.clear('');
    this.position.set(position);
    this.show();
  }
  protected multiple(): void {
    this.service.addAll([
      { severity: 'success', summary: 'Saved', detail: 'Your project is saved.' },
      { severity: 'info', summary: 'Team update', detail: 'Two teammates are online.' },
      { severity: 'warn', summary: 'Review needed', detail: 'Check the remaining draft.' },
    ]);
  }
  protected custom(): void {
    this.service.add({
      key: 'custom',
      summary: 'Keep this draft?',
      detail: 'You can continue editing whenever you are ready.',
      sticky: true,
    });
  }
  protected showHeadless(): void {
    this.service.add({
      key: 'headless',
      summary: 'Upload complete',
      detail: 'All project assets are ready.',
      sticky: true,
    });
  }
  protected readonly example = `import { AvToast, AvToastService } from 'avero-ui';

// Mount one outlet in your application shell:
<av-toast position="top-right" />

// Inject the service in a component:
private readonly toast = inject(AvToastService);
this.toast.add({ severity: 'success', summary: 'Saved', detail: 'Changes saved.', life: 5000 });
this.toast.addAll([{ summary: 'First' }, { summary: 'Second' }]);
this.toast.clear();`;
}
