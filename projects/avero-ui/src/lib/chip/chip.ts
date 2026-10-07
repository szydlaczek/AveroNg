import { NgTemplateOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, contentChild, input, linkedSignal, model, output, TemplateRef } from '@angular/core';

@Component({
  selector: 'av-chip',
  standalone: true,
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  styleUrl: './chip.scss',
  host: { '[class.removed]': '!visible()' },
  template: `
    @if (visible()) {
      @if (image() && !imageFailed()) {
        <img [src]="image()" [alt]="alt()" (error)="imageError($event)" />
      } @else if (iconTemplate(); as template) {
        <span class="icon" aria-hidden="true"><ng-container [ngTemplateOutlet]="template" /></span>
      } @else if (icon()) {
        <span class="icon" [class]="icon()" aria-hidden="true"></span>
      }
      @if (label()) { <span class="label">{{ label() }}</span> }
      <ng-content />
      @if (removable()) {
        <button type="button" class="remove" [attr.aria-label]="removeAriaLabel() || 'Remove ' + (label() || 'chip')" (click)="remove($event)" (keydown.backspace)="remove($event)" (keydown.delete)="remove($event)">
          <svg aria-hidden="true" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.5" /><path d="m6 6 4 4m0-4-4 4" /></svg>
        </button>
      }
    }
  `,
})
export class AvChip {
  readonly label = input('');
  /** Application-provided icon class, or use an #icon template. */
  readonly icon = input('');
  readonly image = input('');
  readonly alt = input('');
  readonly removable = input(false, { transform: booleanAttribute });
  readonly removeAriaLabel = input('');
  readonly visible = model(true);
  readonly onRemove = output<Event>();
  readonly onImageError = output<Event>();
  protected readonly iconTemplate = contentChild<TemplateRef<unknown>>('icon');
  protected readonly imageFailed = linkedSignal(() => { this.image(); return false; });

  protected remove(event: Event): void {
    if (!this.removable() || !this.visible()) return;
    event.preventDefault();
    event.stopPropagation();
    this.visible.set(false);
    this.onRemove.emit(event);
  }

  protected imageError(event: Event): void {
    if ((event.target as HTMLImageElement).getAttribute('src') !== this.image()) return;
    this.imageFailed.set(true);
    this.onImageError.emit(event);
  }
}
