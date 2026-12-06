import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvFloatLabel, AvInput } from 'avero-ui/input';

@Component({
  selector: 'app-component-demo',
  imports: [AvInput, AvFloatLabel, RouterLink],
  templateUrl: './component-demo.html',
  styleUrl: './component-demo.scss',
})
export class ComponentDemo {
  protected readonly emailError = signal('');
  protected readonly emailStatus = signal('');
  protected validateEmail(event: Event): void {
    const field = (event.currentTarget as HTMLFormElement).elements.namedItem(
      'email',
    ) as HTMLInputElement;
    event.preventDefault();
    const error = field.validity.valueMissing
      ? 'Enter your email address.'
      : field.validity.typeMismatch
        ? 'Enter an email address in the format name@example.com.'
        : '';
    this.emailError.set(error);
    this.emailStatus.set(error ? '' : 'Email accepted. This demo does not send any data.');
    if (error) field.focus();
  }
  protected readonly disabled = signal(true);
  protected readonly sections = [
    { label: 'Overview', id: 'overview' },
    { label: 'Sizes', id: 'sizes' },
    { label: 'Float Label', id: 'float-label' },
    { label: 'Disabled', id: 'disabled' },
    { label: 'Accessibility', id: 'accessibility' },
    { label: 'Usage', id: 'usage' },
  ];
  protected readonly sizes = ['sm', 'md', 'lg'] as const;
  protected readonly example =
    '<label for="email">Email address</label>\n<input avInput id="email" type="email"\n  placeholder="you@example.com" />';
  protected readonly floatingExample =
    '<av-float-label label="Email address">\n  <input avInput type="email" placeholder=" " />\n</av-float-label>';
  protected readonly importExample =
    "import { AvFloatLabel, AvInput } from 'avero-ui';\n\n@Component({\n  imports: [AvInput, AvFloatLabel],\n})";
}
