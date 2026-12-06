import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvOrderList, AvOrderListItem, AvOrderListReorderEvent } from 'avero-ui/order-list';
interface Task {
  id: number;
  name: string;
  category: string;
}
@Component({
  selector: 'app-order-list-demo',
  imports: [AvOrderList, AvOrderListItem, AvButton, RouterLink],
  templateUrl: './order-list-demo.html',
  styleUrls: ['./component-demo.scss', './order-list-demo.scss'],
})
export class OrderListDemo {
  private readonly initial: readonly Task[] = [
    { id: 1, name: 'Review requirements', category: 'Planning' },
    { id: 2, name: 'Design the interface', category: 'Design' },
    { id: 3, name: 'Build components', category: 'Development' },
    { id: 4, name: 'Write tests', category: 'Quality' },
    { id: 5, name: 'Prepare documentation', category: 'Documentation' },
  ];
  protected readonly tasks = signal(this.initial);
  protected readonly selection = signal<Task | null>(null);
  protected readonly disabled = signal(false);
  protected readonly event = signal('Select an item to change its position.');
  protected readonly order = computed(() =>
    this.tasks()
      .map((task) => task.name)
      .join(' → '),
  );
  protected readonly sections = ['Overview', 'Keyboard', 'Usage'];
  protected reordered(event: AvOrderListReorderEvent<Task>): void {
    this.event.set(`${event.item.name}: position ${event.from + 1} → ${event.to + 1}.`);
  }
  protected reset(): void {
    this.tasks.set(this.initial);
    this.selection.set(null);
    this.event.set('Order reset.');
  }
  protected readonly code = `<av-order-list inputId="tasks" label="Task priority"
  [(value)]="tasks" [(selection)]="selection"
  (onReorder)="reordered($event)">
  <ng-template [avOrderListItem]="tasks()" let-task>
    <strong>{{ task.name }}</strong>
    <span>{{ task.category }}</span>
  </ng-template>
</av-order-list>`;
}
