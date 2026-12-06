import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvInput } from 'avero-ui/input';
import { AvMessage, AvMessageSeverity } from 'avero-ui/message';

@Component({
  selector: 'app-message-demo',
  imports: [AvMessage, AvButton, AvInput, RouterLink],
  templateUrl: './message-demo.html',
  styleUrls: ['./component-demo.scss', './message-demo.scss'],
})
export class MessageDemo {
  protected readonly severities: AvMessageSeverity[] = [
    'success',
    'info',
    'warn',
    'error',
    'secondary',
    'contrast',
  ];
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected readonly submitted = signal(false);
  protected readonly name = signal('');
  protected readonly saved = signal(false);
  protected update(event: Event): void {
    this.name.set((event.target as HTMLInputElement).value);
    this.saved.set(false);
  }
  protected submit(event: Event): void {
    event.preventDefault();
    this.submitted.set(true);
    this.saved.set(!!this.name().trim());
  }
  protected readonly example = `import { AvMessage } from 'avero-ui';

<av-message severity="success">Success: changes saved.</av-message>
<av-message severity="error" variant="simple" avSize="sm">
  Error: username is required.
</av-message>
<av-message severity="info">
  <ng-template #icon><span>★</span></ng-template>
  You can provide your own content and icon.
</av-message>`;
}
