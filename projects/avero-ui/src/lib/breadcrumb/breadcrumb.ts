import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  input,
  output,
  TemplateRef,
} from '@angular/core';
import { Params, RouterLink, UrlTree } from '@angular/router';

export interface AvBreadcrumbItem {
  label?: string;
  /** CSS class for an icon supplied by the application. */
  icon?: string;
  ariaLabel?: string;
  routerLink?: string | any[] | UrlTree;
  queryParams?: Params;
  fragment?: string;
  url?: string;
  target?: string;
  disabled?: boolean;
  visible?: boolean;
  command?: (event: AvBreadcrumbClickEvent) => void;
}
export interface AvBreadcrumbClickEvent {
  originalEvent: MouseEvent;
  item: AvBreadcrumbItem;
}
export interface AvBreadcrumbItemContext {
  $implicit: AvBreadcrumbItem;
  index: number;
  last: boolean;
}

@Component({
  selector: 'av-breadcrumb',
  standalone: true,
  imports: [NgTemplateOutlet, RouterLink],
  templateUrl: './breadcrumb.html',
  styleUrl: './breadcrumb.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvBreadcrumb {
  readonly model = input<readonly AvBreadcrumbItem[]>([]);
  readonly home = input<AvBreadcrumbItem | null>(null);
  readonly ariaLabel = input('Breadcrumb');
  readonly ariaLabelledBy = input<string | null>(null);
  readonly onItemClick = output<AvBreadcrumbClickEvent>();
  protected readonly itemTemplate = contentChild<TemplateRef<AvBreadcrumbItemContext>>('item');
  protected readonly separatorTemplate = contentChild<TemplateRef<unknown>>('separator');
  protected readonly items = computed(() => {
    const home = this.home();
    return [...(home ? [home] : []), ...this.model()].filter((item) => item.visible !== false);
  });
  protected activate(originalEvent: MouseEvent, item: AvBreadcrumbItem): void {
    if (item.disabled) {
      originalEvent.preventDefault();
      return;
    }
    const event = { originalEvent, item };
    item.command?.(event);
    this.onItemClick.emit(event);
  }
}
