import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  Directive,
  ElementRef,
  inject,
  input,
  model,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
export type AvOrderListAction = 'up' | 'down' | 'first' | 'last';
export interface AvOrderListReorderEvent<T> {
  value: readonly T[];
  item: T;
  from: number;
  to: number;
}
export interface AvOrderListItemContext<T> {
  $implicit: T;
  index: number;
  selected: boolean;
}
@Directive({ selector: 'ng-template[avOrderListItem]', standalone: true })
export class AvOrderListItem<T> {
  readonly avOrderListItem = input.required<readonly T[]>();
  readonly template = inject<TemplateRef<AvOrderListItemContext<T>>>(TemplateRef);
  static ngTemplateContextGuard<T>(
    _directive: AvOrderListItem<T>,
    context: unknown,
  ): context is AvOrderListItemContext<T> {
    return true;
  }
}
@Component({
  selector: 'av-order-list',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './order-list.html',
  styleUrl: './order-list.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvOrderList<T> {
  readonly inputId = input.required<string>();
  readonly label = input('Order items');
  readonly value = model<readonly T[]>([]);
  readonly selection = model<T | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly emptyMessage = input('No items to reorder.');
  readonly onReorder = output<AvOrderListReorderEvent<T>>();
  protected readonly template = contentChild<AvOrderListItem<T>>(AvOrderListItem);
  protected readonly list = viewChild<ElementRef<HTMLElement>>('list');
  protected readonly selectedIndex = computed(() =>
    this.selection() === null
      ? -1
      : this.value().findIndex((item) => Object.is(item, this.selection())),
  );
  protected readonly message = signal('');
  constructor() {
    afterRenderEffect(() => {
      const index = this.selectedIndex();
      if (index >= 0)
        this.list()
          ?.nativeElement.querySelector<HTMLElement>(`[data-index="${index}"]`)
          ?.scrollIntoView?.({ block: 'nearest' });
    });
  }
  protected select(index: number): void {
    if (this.disabled() || index < 0 || index >= this.value().length) return;
    if (!Object.is(this.selection(), this.value()[index])) this.selection.set(this.value()[index]);
    this.list()?.nativeElement.focus({ preventScroll: true });
  }
  protected canMove(action: AvOrderListAction): boolean {
    const index = this.selectedIndex();
    return (
      !this.disabled() &&
      index >= 0 &&
      (action === 'up' || action === 'first' ? index > 0 : index < this.value().length - 1)
    );
  }
  protected move(action: AvOrderListAction): void {
    if (!this.canMove(action)) return;
    const from = this.selectedIndex();
    const to =
      action === 'first'
        ? 0
        : action === 'last'
          ? this.value().length - 1
          : from + (action === 'up' ? -1 : 1);
    const value = [...this.value()];
    const [item] = value.splice(from, 1);
    value.splice(to, 0, item);
    this.value.set(value);
    this.onReorder.emit({ value: [...value], item, from, to });
    this.message.set(`Moved item from position ${from + 1} to ${to + 1}.`);
  }
  protected key(event: KeyboardEvent): void {
    if (this.disabled() || !this.value().length) return;
    const actions: Record<string, AvOrderListAction> = {
      ArrowUp: 'up',
      ArrowDown: 'down',
      Home: 'first',
      End: 'last',
    };
    if (event.altKey && actions[event.key]) {
      event.preventDefault();
      this.move(actions[event.key]);
      return;
    }
    const index = this.selectedIndex();
    const target =
      event.key === 'Home'
        ? 0
        : event.key === 'End'
          ? this.value().length - 1
          : event.key === 'ArrowDown'
            ? Math.min(index + 1, this.value().length - 1)
            : event.key === 'ArrowUp'
              ? Math.max(0, index - 1)
              : event.key === ' ' || event.key === 'Enter'
                ? Math.max(0, index)
                : null;
    if (target !== null) {
      event.preventDefault();
      this.select(target);
    }
  }
}
