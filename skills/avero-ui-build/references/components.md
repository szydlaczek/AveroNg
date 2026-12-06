# Component selection and API checks

These names and selectors come from the source checkout. Confirm the installed version before using inputs not shown here. Library aggregate exports are in `projects/avero-ui/src/public-api.ts`; per-component public entrypoints use `avero-ui/<component>` (for example `avero-ui/table`). Individual implementations live under `projects/avero-ui/src/lib/<component>/`. Working examples are `projects/playground/src/app/<component>-demo.ts` and `.html`. The Input example is `component-demo.*`.

## Frequent choices

| Need            | Public import and selector                 | Details that affect implementation                                                                                                                                                             |
| --------------- | ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text field      | `AvInput`, `input[avInput]`                | Native form accessor and attributes; `avSize`: `sm`, `md`, `lg`. Add a visible native label.                                                                                                   |
| Multiline field | `AvTextarea`, `textarea[avTextarea]`       | Native form accessor; `autoResize`, `variant`: `outlined` or `filled`, and `avSize`.                                                                                                           |
| Floating label  | `AvFloatLabel`, `av-float-label`           | Required `label`. Wrap one compatible field with `placeholder=" "`.                                                                                                                            |
| Action          | `AvButton`, `button[avButton]`             | `variant`: `primary`, `secondary`, `ghost`, `danger`; `avSize`; `type` defaults to `button`.                                                                                                   |
| Select          | `AvDropdown`, `av-dropdown`                | Required `inputId` and `label`. `options`: `{ label, value, disabled? }[]`; `filter`, `showClear`, `invalid`, `describedBy`. Uses Angular forms; values use `Object.is`, so use stable values. |
| Checkbox        | `AvCheckbox`, `av-checkbox`                | Required `label`; `inputId`; binary boolean by default. For array membership use `[binary]="false"` plus `value`; `indeterminate` is two-way.                                                  |
| Numeric field   | `AvInputNumber`, `av-input-number`         | Required `inputId` and `label`; form value `number \| null`; `min`, `max`, `step`, `showButtons`; `onChange` emits `{value, originalEvent}`.                                                   |
| Date field      | `AvCalendar`, `av-calendar`                | Required `inputId` and `label`; form value `Date \| null`; `minDate`, `maxDate`; `onSelect` emits a local date or null on user interaction.                                                    |
| Content panel   | `AvCard`, `av-card`                        | `header`, `subHeader`, `headingLevel`; custom template directives `AvCardHeader`, `AvCardTitle`, `AvCardSubtitle`, `AvCardFooter` need their own imports.                                      |
| Toolbar         | `AvToolbar`, `av-toolbar`                  | Project content or `#start`, `#center`, `#end` templates; typed `AvToolbarStart/Center/End` template directives are also available.                                                            |
| Breadcrumbs     | `AvBreadcrumb`, `av-breadcrumb`            | `[model]` array, optional `[home]`, `ariaLabel`; items accept `routerLink`, `url`, `command`, `disabled`, `visible`.                                                                           |
| Data table      | `AvTable`, `av-table`                      | Required `columns`: `AvTableColumn<T>[]`; `value`, `label`, `paginator`, `rows`, `trackBy`, `loading`, `emptyMessage`. `AvTableCell` custom template is described below.                       |
| Long list       | `AvVirtualScroller`, `av-virtual-scroller` | Fixed `itemSize` in pixels; `items`, `scrollHeight`, `buffer`; `AvVirtualScrollerItem` typed template. Variable-height rows are not supported.                                                 |
| Dialog          | `AvDialog`, `av-dialog`                    | `[(visible)]`, `header`, stable `inputId`; `[modal]="true"` for a modal (default false); `width`, `breakpoints`; `#footer` gets `let-close="close"`.                                           |
| Inline feedback | `AvMessage`, `av-message`                  | `severity`: `success`, `info`, `warn`, `error`, `secondary`, `contrast`; `text` or projected content; errors default to alert.                                                                 |
| Notification    | `AvToast` and `AvToastService`             | Mount `<av-toast />` before calling service `add`/`addAll`; messages are not queued before an outlet exists. Shared service scope and matching keys are required.                              |
| Chart           | `AvChart`, `av-chart`                      | `type`, `data`, `options`, `height`, `ariaLabel`; `onDataSelect`, `onError`, `onReady`. Chart.js loads in a browser render callback.                                                           |

## Typed templates and events

`input[avInput]` and `textarea[avTextarea]` are Angular components on native elements. A plain template reference on their hosts refers to the component instance, so do not read `#field.value` as if it were the native element. Read the form control or use a typed native `input` event handler, as the starter does.

`AvTableCell` uses a binding, not a bare attribute:

```html
<ng-template [avTableCell]="members()" let-member let-column="column" let-value="value">
  @if (column.field === 'name') {
  <strong>{{ member.name }}</strong>
  } @else { {{ value }} }
</ng-template>
```

The context has `$implicit` row, `column`, cell `value`, and `index`. Import `AvTableCell` in addition to `AvTable`.

Table `onSort` emits `{ field, order: 1 | -1 }`. `onPageChange` and `onPage` emit the same `{ page, rows, first }` event with zero-based page/offset; subscribe to one of them to avoid duplicate requests. Client tables sort and slice their `value`; `[lazy]="true"` delegates these operations to the app.

For `AvTabs` and `AvStepper`, supply a stable unique `inputId` and inspect their composition examples first: they use multiple cooperating component classes. The stepper's `linear` mode controls header navigation; application validation and Next/Back actions remain application behavior.

For menus, trees, upload, auto-complete, and dynamic dialogs, inspect their public interfaces and demos before composing them. Similar component names in other libraries do not imply compatible templates, output names, or configuration objects. Icon class inputs refer to CSS supplied by the app; Avero does not install an icon font automatically.
