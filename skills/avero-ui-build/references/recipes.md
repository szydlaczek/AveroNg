# Recipes beyond the starter

## Dashboard or CRUD page

Use [workspace-page.ts](../assets/workspace-page.ts) and its [stylesheet](../assets/workspace-page.scss) as a compilable standalone starting point. Add it with the application's chosen route, for example:

```typescript
{ path: 'workspace', loadComponent: () => import('./workspace-page').then(m => m.WorkspacePage) }
```

The starter's member store is in memory. Its notice and toast say so; connect the real API and adjust those messages when persistence is implemented. Add the target application's navigation and permission checks when adapting the shell.

## Server-side table paging

```html
<av-table
  [value]="records()"
  [columns]="columns"
  label="Products"
  [lazy]="true"
  paginator
  [rows]="pageSize"
  [pageIndex]="pageIndex()"
  [totalRecords]="total()"
  [loading]="loading()"
  [trackBy]="trackProduct"
  (onPageChange)="loadPage($event)"
  (onSort)="sortAndReload($event)"
/>
```

Import `AvTable` and types `AvTableColumn`, `AvTablePageEvent`, `AvTableSortEvent`. `value` contains the requested page, and `totalRecords` is the server's full matching count. Load the initial page explicitly; the component does not perform HTTP requests. Filter/sort changes normally reset app `pageIndex` to zero, update the server query, and reload. The lazy table does not sort server data locally. Disable duplicate requests by handling only one paging output.

Cancel or sequence requests so a slow previous response cannot replace newer query results. Restore a usable state on failure, expose a retry, and clear `loading` for the current request. Define whether the app keeps old rows or clears them during a reload.

## Large fixed-height lists

```html
<av-virtual-scroller [items]="rows()" [itemSize]="48" scrollHeight="400px" label="Activity">
  <ng-template [avVirtualScrollerItem]="rows()" let-row let-index="index">
    <div class="activity-row">{{ index + 1 }}. {{ row?.label }}</div>
  </ng-template>
</av-virtual-scroller>
```

Import `AvVirtualScroller` and `AvVirtualScrollerItem`. Make the rendered row occupy exactly `itemSize` pixels on the scroll axis; variable-height wrapping content is unsuitable. In lazy mode, `onLazyLoad` emits `{first,last}`, with an exclusive `last` including the render buffer. `items` is indexed by absolute position, not a page-sized slice. Fill unloaded positions with `undefined` and provide an appropriate loading template. Use server pagination instead when it better matches the data and interaction.

## Dialogs and notifications

`AvDialog` exposes `visible` as an Angular model; `[(visible)]="dialogOpen"` accepts a writable signal. Use `[modal]="true"` explicitly for a modal. A `#footer` template receives a `close` callback. Set a meaningful header or `ariaLabel`, preserve focus restoration, and keep submit buttons associated with the form. See the starter for an accessible validation-and-close workflow.

Mount one `<av-toast />` in the relevant shared shell and inject `AvToastService` in callers. `add({severity:'success', summary:'Saved', detail:'…'})` sends to the unkeyed outlet; keyed outlets need the same `key` on the message. Avoid emitting notifications in a constructor before the outlet subscribes. Use `AvMessage` for persistent contextual errors; a disappearing toast alone is insufficient for an actionable form failure.

## Chart route

```typescript
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AvChart, type AvChartData, type AvChartOptions } from 'avero-ui/chart';

@Component({
  selector: 'app-metrics-page',
  imports: [AvChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Quarterly revenue</h1>
    <av-chart
      type="bar"
      [data]="data"
      [options]="options"
      height="320px"
      ariaLabel="Quarterly revenue in thousands"
    />
    <p>Revenue: Q1 42, Q2 58, Q3 73, Q4 91 thousand.</p>
  `,
})
export class MetricsPage {
  readonly data: AvChartData = {
    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
    datasets: [{ label: 'Revenue', data: [42, 58, 73, 91], backgroundColor: '#0f766e' }],
  };
  readonly options: AvChartOptions = {
    animation: false,
    scales: { y: { beginAtZero: true } },
  };
}
```

For live light/dark switching, derive concrete axis, legend, grid, and radial-label colors from application theme state and replace `options`. Use the source checkout's `chart-demo.ts` as an example; this theme integration belongs to the consuming app, not an exported Avero theme service.
