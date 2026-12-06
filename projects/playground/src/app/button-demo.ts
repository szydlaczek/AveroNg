import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';

@Component({
  selector: 'app-button-demo',
  imports: [AvButton, RouterLink],
  templateUrl: './button-demo.html',
  styleUrls: ['./component-demo.scss', './button-demo.scss'],
})
export class ButtonDemo {
  protected save(): void {
    this.clicks.update((count) => count + 1);
  }
  protected readonly variants = ['primary', 'secondary', 'ghost', 'danger'] as const;
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected readonly sections = ['Overview', 'Variants', 'Sizes', 'Disabled', 'Usage'];
  protected readonly disabled = signal(true);
  protected readonly clicks = signal(0);
  protected readonly example = '<button avButton type="button">Save changes</button>';
  protected readonly variantExample =
    '<button avButton>Primary</button>\n<button avButton variant="secondary">Secondary</button>\n<button avButton variant="ghost">Ghost</button>\n<button avButton variant="danger">Danger</button>';
  protected readonly usage =
    "import { AvButton } from 'avero-ui';\n\n@Component({\n  imports: [AvButton],\n})";
}
