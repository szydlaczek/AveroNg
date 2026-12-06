# AveroUi

## Color themes

Import the shared theme once in your global stylesheet:

```scss
@use 'avero-ui/styles/theme';
```

Light is the default. Set `data-theme="dark"` on the `<html>` element for the
graphite dark palette, and remove it or use `data-theme="light"` to return to light.
Shared semantic tokens such as `--av-surface`, `--av-text`, `--av-border` and
`--av-primary` theme components consistently. Existing component-specific tokens
(for example `--av-card-background`) take precedence. Apply the attribute on
`<html>` so tooltips and dynamically created dialogs receive the same theme.

## InputOtp

Import `AvInputOtp` with `FormsModule` or `ReactiveFormsModule`.

```html
<av-input-otp
  inputId="code"
  label="Verification code"
  [length]="6"
  integerOnly
  [(ngModel)]="code"
  [separatorAfter]="3"
/>
```

`inputId` and `label` are required. `length` defaults to 4 and is clamped to 1–32.
The value is a string (preserves leading zeros), or null when empty. Nonempty
incomplete/malformed codes return an `otp` validation error; add
`Validators.required` for mandatory codes. `integerOnly` accepts ASCII digits;
otherwise non-whitespace printable characters are accepted. `mask` hides values.

Supports `disabled`, `readonly`, `required`, `invalid`, `describedBy`, `avSize`
(`sm`, `md`, `lg`), `variant` (`outlined`, `filled`) and `characterLabel` for
localized field labels. `separatorAfter` inserts a visual separator after that
position; `ng-template #separator` replaces its content. Standard input CSS tokens
apply, plus `--av-input-otp-width`, `--av-input-otp-gap`,
`--av-input-otp-separator-color`, `--av-input-otp-filled-background`.

Typing overwrites and advances; arrows and Home/End navigate. Backspace clears
and moves back; Delete clears in place. Native Tab order remains available.
Full-code paste/autofill replaces all cells; partial paste starts at the focused
cell. Composition text is handled on completion. The code row is always LTR.
The first input uses `autocomplete="one-time-code"`; browser support varies.

`onChange` and `onComplete` emit `AvInputOtpChangeEvent` with `value` and
`originalEvent`. Completion fires when a user edit leaves all cells filled,
without submitting. Form writes/reset are silent. Changing `length` or
`integerOnly` reformats the display without rewriting the model. Reset the value
when changing its meaning. See `/input-otp` for working examples.

## InputMask

Import `AvInputMask` with `FormsModule` or `ReactiveFormsModule`.

```html
<av-input-mask
  inputId="phone"
  label="Phone"
  mask="(999) 999-9999"
  [(ngModel)]="phone"
  showClear
  inputmode="tel"
/>
```

`9` accepts digits, `a` ASCII letters, `*` either; other characters are literals.
Escape tokens with a backslash. All positions after `?` are optional.
`slotChar` defaults to `_` or accepts a positional guide like `dd/mm/yyyy`.
`unmask` emits only entered characters; otherwise values contain formatting.
Empty values emit null. `autoClear` (true by default) clears incomplete input on
blur. Incomplete nonempty values have an Angular `mask` validation error; use
`Validators.required` for mandatory fields. Date masks only check structure.

Typing overwrites slots; Backspace/Delete leave other positions in place.
Selection replacement, raw/formatted paste and composition input are supported.
`onInput` and `onComplete` emit `AvInputMaskEvent` with `value`, `unmaskedValue`
and `originalEvent`. Completion means the required portion became complete.
`onClear` emits its original event. Programmatic writes emit no user events.

Required inputs: `inputId`, `label`, `mask`. Also supports `placeholder`,
`disabled`, `readonly`, `required`, `invalid`, `describedBy`, `autocomplete`,
`inputmode`, `name`, `showClear`, `clearLabel`, `avSize` (`sm`, `md`, `lg`),
`fluid`, `variant` (`outlined`, `filled`). Changing a mask reformats the display
without rewriting the form value; reset the model when changing its meaning.
Input theme tokens apply, plus `--av-input-mask-filled-background`.
See `/input-mask` for working examples.

## InputGroup

Import `AvInputGroup` and `AvInputGroupAddon` with the controls you use.

```html
<label for="price">Price</label>
<av-input-group>
  <av-input-group-addon id="currency">USD</av-input-group-addon>
  <input avInput id="price" type="number" aria-describedby="currency" [formControl]="price" />
  <button avButton type="button" (click)="save()">Save</button>
</av-input-group>
```

Layout components with no inputs/outputs or form accessor. Supported segments:
direct native `avInput` fields, `avButton` buttons/links, `AvIconField`,
`AvFloatLabel` and `AvInputGroupAddon`. Addons accept text, SVGs, buttons and
independently labeled checkbox/radio controls. Dropdown/InputNumber composite
controls are not styled by this implementation. Use consistent `avSize` on
inputs and buttons; addons follow the input height. Logical corners support RTL.

Label each input and interactive addon. Connect meaningful units/prefixes with
`aria-describedby`; set `aria-hidden` only on decorative content. Focus, form
binding, validation and disabled state remain on each control. The group adds
no focus stops or ARIA roles. Groups remain on one line, so keep addons concise.

Tokens: `--av-input-group-radius`, `--av-input-group-border`,
`--av-input-group-addon-background`, `--av-input-group-addon-color`,
`--av-input-group-addon-padding`. See `/input-group` for working examples.

## IconField

Import `AvIconField`, `AvInputIcon` and `AvInput`.

```html
<label for="search">Search</label>
<av-icon-field>
  <av-input-icon>⌕</av-input-icon>
  <input avInput id="search" [(ngModel)]="query" />
</av-icon-field>
```

Use one native `avInput` and one or two direct-child `av-input-icon` elements.
Default `iconPosition="auto"` follows element order: an icon before the input is
leading, after it is trailing. For one icon, `left` or `right` overrides its side;
positions use logical start/end in RTL. SVGs and icon-font classes are supported.
Size and padding follow the input's `avSize` (`sm`, `md`, `lg`). Native values,
events, validation and disabled state remain on the input.

Icons are decorative (`aria-hidden`) and do not intercept pointer events. Do not
put interactive controls inside them. Label the input and expose meaningful
status in separate accessible text. `AvFloatLabel` can wrap `av-icon-field`;
keep `placeholder=" "` on the input to enable native empty-state detection.

Customize `--av-icon-field-color`, `--av-icon-field-size`, `--av-icon-field-inset`
and `--av-icon-field-gap` on the wrapper. See `/icon-field` for examples.

## ColorPicker

Import `AvColorPicker` with `FormsModule` or `ReactiveFormsModule`.

```html
<av-color-picker inputId="brand" label="Brand color" [(ngModel)]="color" />
<av-color-picker inputId="accent" label="Accent color" [formControl]="accent" inline />
```

`format` accepts `hex` (default, six digits without #), `rgb` (`{ r, g, b }`,
0–255), or `hsb` (`{ h, s, b }`, hue 0–360 and percentages 0–100). Exported types:
`AvColorPickerFormat`, `AvColorPickerValue`, `AvColorPickerRGB`, `AvColorPickerHSB`
and `AvColorPickerChangeEvent`. Writes accept HEX with/without #, shorthand HEX,
RGB or HSB objects. Finite channels are clamped; malformed values behave as empty.
Null/reset leaves the form empty; `defaultColor` (default `ff0000`) only supplies
the initial palette until a user edits it or confirms with Done/Enter.

Provide unique `inputId` and `label`. Supports `inline`, `disabled`, `readonly`,
`required`, `invalid`, `describedBy` and `avSize` (`sm`, `md`, `lg`). Required
validation belongs to Angular forms. `onChange` emits `{ value, originalEvent }`
for user edits; form writes emit nothing. `onShow` and `onHide` report popup state.
Changing `format` affects subsequent user emissions, not the existing form value.

The pointer palette has equivalent labeled hue, saturation and brightness native
sliders and an editable HEX field. Invalid HEX edits restore the previous color.
Popup opening focuses Hue; arrows and Home/End adjust sliders, Enter/Done confirms,
Escape closes and restores focus, and Tab follows normal focus order. Edits apply
immediately; Escape does not revert them. Localize using `hueLabel`,
`saturationLabel`, `brightnessLabel`, `hexLabel` and `closeLabel`.

The local popup opens above when appropriate; allow visible overflow on ancestors.
Input theme tokens apply, plus `--av-color-picker-background`,
`--av-color-picker-accent`, `--av-color-picker-button-color`, and
`--av-color-picker-invalid`. See `/color-picker` for examples.

## CascadeSelect

Import `AvCascadeSelect` with `FormsModule` or `ReactiveFormsModule`.

```html
<av-cascade-select
  inputId="city"
  label="City"
  [options]="countries"
  optionLabel="cname"
  optionGroupLabel="name"
  [optionGroupChildren]="['states', 'cities']"
  [(ngModel)]="city"
  showClear
/>
```

Options can use arbitrary nested objects; list child property names in hierarchy
order. Only leaves are selectable, including when a group has an empty array.
The value is the leaf object by default; `optionValue="code"` stores its property
instead. `dataKey` compares object values by a unique property. Null/undefined are
reserved for no selection. Property names support dot paths. `optionDisabled`
defaults to `disabled`; disabled groups also disable their descendants.

Provide a unique `inputId` and `label`. Inputs include `placeholder`, `showClear`,
`clearLabel`, `disabled`, `loading`, `required`, `invalid`, `describedBy`, `fluid`,
`avSize` (`sm`, `md`, `lg`), `variant` (`outlined`, `filled`) and `emptyMessage`.
Use Angular validators for required fields. Programmatic writes and asynchronous
option changes do not emit selection events. `onChange` emits `{ value,
originalEvent }`, `onSelectedElement` emits the original leaf (null on clear), and
`onClear` emits the clear event.

Templates: `#option` and `#value` receive the original option as `$implicit`;
`#header`, `#footer`, `#dropdownicon`, `#loadingicon`, `#optiongroupicon` customize
the panel and icons. Keep option/value templates presentational. Up/Down and
Home/End navigate siblings, Right enters a group, Left returns (reversed in RTL),
Enter/Space selects, Escape closes, and Tab leaves. Typing an initial finds a sibling.
The combobox uses an accessible tree popup with level, position and active item.

The locally positioned panel opens above if needed and scrolls on narrow screens.
Ancestors must allow visible overflow. Input theme tokens apply, plus
`--av-cascade-select-option-hover`, `--av-cascade-select-option-selected`,
`--av-cascade-select-accent`, `--av-cascade-select-filled-background` and
`--av-cascade-select-invalid`. See `/cascade-select` for working examples.

## ScrollPanel

Import `AvScrollPanel` from `avero-ui`.

```html
<av-scroll-panel inputId="notes" ariaLabel="Project notes" style="height: 280px">
  <p>Your scrollable content goes here.</p>
</av-scroll-panel>
```

Set a height (and optionally width) on the host. Provide a unique `inputId` and
`ariaLabel` or `ariaLabelledBy`. Custom scrollbars appear only when their axis
overflows. Space for both tracks is always reserved to avoid layout shifts.
Wheel, touch and native viewport keyboard scrolling remain available.

Focusable scrollbars support arrows, PageUp/PageDown, Home/End, pointer dragging
and paging by clicking the track. `step` is the arrow increment in pixels (40 by
default). `horizontalLabel` and `verticalLabel` customize their accessible names.
Each scrollbar exposes its pixel range and references the controlled viewport.

`scrollTo(options)` accepts native `ScrollToOptions` and respects reduced motion.
`onScroll` emits `AvScrollPanelEvent` with `originalEvent`, `scrollTop` and
`scrollLeft` (negative horizontal coordinates in RTL). Resize/content observers
update geometry automatically; `refresh()` handles unobserved external changes
such as inherited direction changes. Observers are disconnected on destruction.

Theme tokens: `--av-scroll-panel-bar-size`, `--av-scroll-panel-bar-radius`,
`--av-scroll-panel-track-background`, `--av-scroll-panel-bar-background`,
`--av-scroll-panel-bar-hover`, `--av-scroll-panel-focus`. See `/scroll-panel`.

## Fieldset

Import `AvFieldset` from `avero-ui`.

```html
<av-fieldset inputId="details" legend="Project details" toggleable [(collapsed)]="collapsed">
  <label for="project-name">Project name</label>
  <input avInput id="project-name" />
</av-fieldset>
```

Provide a unique `inputId` and a legend or a direct child header template.
`ng-template avFieldsetHeader` (import `AvFieldsetHeader`) or `ng-template #header`
replaces the legend text; the directive takes precedence. Keep toggleable header
content presentational because it is rendered inside a native button.

`toggleable` defaults to false; non-toggleable content stays visible even when
`collapsed` is true. `[(collapsed)]` supports controlled state. `disabled` only
locks the legend toggle; it does not disable projected fields or external updates.
Content is eagerly created and preserved when hidden.

`onBeforeToggle` and `onAfterToggle` emit `AvFieldsetToggleEvent` containing
`originalEvent` and the next `collapsed` state, immediately before and after a user
toggle. External updates do not emit these events. The native button handles
Enter/Space and exposes `aria-expanded` and `aria-controls`. Optional
`toggleAriaLabel` and `toggleAriaLabelledBy` customize its accessible name.

Theme tokens: `--av-fieldset-background`, `--av-fieldset-border`,
`--av-fieldset-radius`, `--av-fieldset-color`, `--av-fieldset-legend-color`,
`--av-fieldset-hover`, `--av-fieldset-accent`. See `/fieldset` for working examples.

## Splitter

Import `AvSplitter` and `AvSplitterPanel` from `avero-ui`.

```html
<av-splitter
  inputId="workspace"
  style="height: 300px"
  [(panelSizes)]="sizes"
  [minSizes]="[15, 25]"
  [separatorLabels]="['Resize navigation']"
>
  <ng-template avSplitterPanel>Navigation</ng-template>
  <ng-template avSplitterPanel>Workspace</ng-template>
</av-splitter>
```

Supply direct child `avSplitterPanel` templates, or `ng-template #panel` references
without importing the directive. Do not mix the two styles in one splitter.
Use a unique `inputId` and an explicit height. Nest independent splitters inside
panel templates. `layout` accepts `horizontal` (default) or `vertical`.

`panelSizes` contains relative weights (equal by default); `[(panelSizes)]` reports
percentages during resizing. `minSizes` specifies percentage minimums, excluding
gutters; totals above 100 are proportionally reduced. Invalid or negative sizes
are normalized. `gutterSize` defaults to 10px (minimum 4), `step` to one percentage
point. `disabled` blocks user resizing while external updates remain supported.

Drag using mouse, touch or pen, or focus the separator and use the corresponding
arrow keys. Home/End select its minimum/maximum. Horizontal resizing respects RTL.
`separatorLabels` supplies accessible names; each separator exposes its value,
limits, orientation and controlled panel. `onResizeStart` and `onResizeEnd` emit
`AvSplitterResizeEvent` with `sizes` and `originalEvent`. Cancellation ends at the
current sizes. Content changes do not emit resize events.

Theme tokens: `--av-splitter-background`, `--av-splitter-color`,
`--av-splitter-border`, `--av-splitter-radius`, `--av-splitter-gutter-background`,
`--av-splitter-handle-color`, `--av-splitter-accent`. See `/splitter` for examples.

## Toolbar

Import `AvToolbar`, `AvToolbarStart`, `AvToolbarCenter` and `AvToolbarEnd` from `avero-ui`.

```html
<av-toolbar aria-label="Project actions">
  <ng-template avToolbarStart><button avButton>New</button></ng-template>
  <ng-template avToolbarCenter><input avInput aria-label="Search projects" /></ng-template>
  <ng-template avToolbarEnd><button avButton>Save</button></ng-template>
</av-toolbar>
```

Direct child `ng-template #start`, `#center` and `#end` references are also supported
without the slot directive imports. A slot directive takes precedence over its
named reference. Plain projected content works without templates.

The root uses `role="toolbar"`; provide `aria-label` or `aria-labelledby`.
Controls keep their native keyboard behavior and normal Tab order. Sections wrap
when space is limited. Customize with `--av-toolbar-background`, `--av-toolbar-color`,
`--av-toolbar-border`, `--av-toolbar-radius`, `--av-toolbar-padding` and
`--av-toolbar-gap`. Working examples are available at `/toolbar`.

## Tabs

Import `AvTabs`, `AvTabList`, `AvTab`, `AvTabPanels` and `AvTabPanel` from `avero-ui`.

```html
<av-tabs inputId="project" [(value)]="active">
  <av-tab-list ariaLabel="Project">
    <av-tab value="overview">Overview</av-tab>
    <av-tab value="draft">Draft</av-tab>
  </av-tab-list>
  <av-tab-panels>
    <av-tab-panel value="overview">Project overview</av-tab-panel>
    <av-tab-panel value="draft" lazy>
      <ng-template #content><input aria-label="Draft" /></ng-template>
    </av-tab-panel>
  </av-tab-panels>
</av-tabs>
```

Provide a unique `inputId`, an initial `value`, and matching unique string or number
values for tabs and panels. `[(value)]` supports controlled selection;
`activate(value)` selects an existing enabled tab. `disabled` on a tab or container
blocks user interaction, while external value changes remain supported.

`scrollable` adds horizontal scrolling and navigation buttons. `AvTabList` accepts
`ariaLabel`, `previousLabel` and `nextLabel` for accessible, localizable labels.
Left/Right, Home and End move focus, skipping disabled tabs. Enter/Space select;
`selectOnFocus` also selects on focus. Custom headers should be presentational.

`lazy` on the container or panel delays `ng-template #content` until first
activation and preserves its state when hidden. Plain projected content is eager.
No initial value (or a removed selected tab) leaves all panels hidden and the
first enabled tab keyboard reachable; selection remains application controlled.

Theme tokens: `--av-tabs-accent`, `--av-tabs-color`, `--av-tabs-muted`,
`--av-tabs-border`, `--av-tabs-background`, `--av-tabs-hover`,
`--av-tabs-panel-padding`. See `/tabs` in the playground.

## Stepper

Import `AvStepper`, `AvStepList`, `AvStep`, `AvStepPanels`, `AvStepPanel` from
`avero-ui`. Use `AvStepItem` for vertical layouts.

```html
<av-stepper inputId="setup" [(value)]="active">
  <av-step-list ariaLabel="Account setup">
    <av-step [value]="1">Details</av-step>
    <av-step [value]="2">Review</av-step>
  </av-step-list>
  <av-step-panels>
    <av-step-panel [value]="1">
      <ng-template #content let-next="activateCallback">
        <p>Enter your details here.</p>
        <button (click)="next(2)">Next</button>
      </ng-template>
    </av-step-panel>
    <av-step-panel [value]="2">
      <ng-template #content let-next="activateCallback">
        <p>Review your details.</p>
        <button (click)="next(1)">Back</button>
      </ng-template>
    </av-step-panel>
  </av-step-panels>
</av-stepper>
```

Initialize `active` to `1`. `inputId` is required and must be unique on the page.
Step values are unique strings or numbers; numeric `0` and string `'0'` are distinct.
Match each horizontal step with one panel. For vertical layout, replace the list
and panels containers with an `av-step-item [value]="..."` per step, containing
an `av-step` and `av-step-panel`; both inherit the item's value.

`linear` locks inactive headers; call the panel context's `activateCallback(value)`
or the stepper's `activate(value)` after application validation. These methods
reject missing or disabled destinations. `disabled` on stepper, step or step item
blocks user navigation; direct model writes still work. Inner form controls manage
their own disabled state. `valueChange` supports two-way binding.

Optional `ng-template #content` is created on first activation and retained while
hidden. Its context provides `activateCallback`, `value`, and `active`. Ordinary
projected content is created immediately. Removing a step preserves the current
model value; the application should select a remaining step if needed.

Horizontal headers use tabs with Left/Right, vertical headers use expandable
buttons with Up/Down. Home/End focus the first/last enabled header; Enter/Space
activate. Callback navigation from focused panel content moves focus to the new
header. Custom header content must not contain interactive controls.
Theme tokens: `--av-stepper-accent`, `--av-stepper-active-color`,
`--av-stepper-color`, `--av-stepper-border`, `--av-stepper-background`,
`--av-stepper-hover`. See the playground `/stepper` for working examples.

## Switch

Import `AvSwitch` with `FormsModule` or `ReactiveFormsModule`.

```html
<av-switch label="Notifications" [(ngModel)]="enabled" (onChange)="changed($event)" />
<av-switch label="Updates" [formControl]="updates" />
```

The value is boolean. `label` is required and is associated with the native
checkbox using `role="switch"`. Supports `inputId`, `name`, `avSize` (`sm`, `md`,
`lg`), `disabled`, `readonly`, `required`, `invalid`, and `describedBy`.
Use `Validators.requiredTrue` when the form requires an enabled setting.
Tab focuses and Space toggles. Read-only switches remain focusable but cannot
be changed by the user. Animation respects reduced-motion preferences.

`onChange` emits `AvSwitchChangeEvent` with `{ checked: boolean, originalEvent: Event }`
only for user changes. Form writes and resets do not emit it. Customize
`--av-switch-accent`, `--av-switch-background`, `--av-switch-thumb`,
`--av-switch-border`, `--av-switch-focus`, and `--av-switch-disabled-opacity`.

## Dropdown

### Selection event

```html
<av-dropdown
  inputId="city"
  label="City"
  [options]="cities"
  [(ngModel)]="city"
  showClear
  (onSelectedElement)="onCitySelected($event)"
/>
```

`onSelectedElement` emits `AvDropdownOption | null`: the full option on user
selection (mouse or keyboard, including selecting the current option again), or
`null` when the user clears the field. Disabled options, navigation, filtering,
`setValue` and `reset` do not emit this event. Use a form control's `valueChanges`
when you need to observe programmatic value changes as well.

Import `AvDropdown` with `FormsModule` or `ReactiveFormsModule`.

```ts
const cities: AvDropdownOption<string>[] = [
  { label: 'Warsaw', value: 'waw' },
  { label: 'London', value: 'lon' },
  { label: 'Unavailable', value: 'off', disabled: true },
];
```

```html
<av-dropdown inputId="city" label="City" [options]="cities" [(ngModel)]="city" filter showClear />
```

`inputId` must be unique and `label` is required. `options` is a flat array of
`AvDropdownOption<T>` objects. Values use `Object.is`; use primitive IDs or stable
object references. Reserve `null` and `undefined` for no selection. Clearing emits
`null`. Options can arrive asynchronously without changing the form value.

Supports `avSize` (`sm`, `md`, `lg`), `disabled`, `required` (ARIA only; use Angular
validators), `invalid`, `describedBy`, `placeholder`, `filter`, `showClear`,
`filterPlaceholder`, `emptyMessage`, and `clearLabel`. Filtering matches labels
without case sensitivity. Arrows navigate enabled options, Enter/Space selects,
Escape cancels, and Tab leaves. Home/End navigate the list (inside the search box
they retain normal text editing behavior). Typing on the trigger jumps by initial.

The panel is positioned within the component and opens above when space below is
limited. Ancestors must allow visible overflow; body portals, option groups,
editable values and virtual scrolling are not included. Input CSS tokens apply,
plus `--av-dropdown-option-hover`, `--av-dropdown-option-selected`, and
`--av-dropdown-accent`.

## Checkbox

Import `AvCheckbox` and `FormsModule` or `ReactiveFormsModule`.

```html
<av-checkbox label="Remember me" [(ngModel)]="remember" />
<av-checkbox label="Accept terms" [formControl]="accepted" />
<av-checkbox label="Email" [binary]="false" value="email" [(ngModel)]="channels" />
```

Boolean mode is the default. Set `[binary]="false"` for an array of selected
values. Values use `Object.is` comparison; use stable primitive IDs or the same
object references. Group updates create a new array. Use `Validators.requiredTrue`
for a mandatory boolean control.

`label` is required and is associated through native label nesting. Optional inputs:
`inputId`, `name`, `avSize` (`sm`, `md`, `lg`), `disabled`, `required`, `invalid`,
and `describedBy`. `[(indeterminate)]` supports a mixed state and clears on user
activation; compute it from child selections for a select-all checkbox.
Tab and Space retain native keyboard behavior. Customize `--av-checkbox-accent`,
`--av-checkbox-check`, `--av-checkbox-border`, `--av-checkbox-background`,
`--av-checkbox-radius`, `--av-checkbox-focus`, and `--av-checkbox-disabled-opacity`.

## Password

Import `AvPassword` plus `FormsModule` or `ReactiveFormsModule` in your application.

```html
<av-password inputId="account-password" label="Password" [formControl]="password" />
<av-password
  inputId="login-password"
  label="Password"
  autocomplete="current-password"
  [(ngModel)]="loginPassword"
  [feedback]="false"
  floatingLabel
/>
```

Use a unique `inputId` for each instance. Supports `avSize` (`sm`, `md`, `lg`),
`disabled`, `readonly`, `required`, `name`, `placeholder`, `autocomplete`,
`invalid`, and `describedBy` (IDs of external hints or errors).
`toggleMask` and `feedback` default to true; `floatingLabel` defaults to false.
The eye button works with the keyboard. Leaving the component, resetting its
value, disabling it, or pressing Escape hides the password again. Escape also
dismisses feedback until the next edit or focus entry.

Feedback is displayed below the field while it contains focus. The local heuristic
uses length and character variety; it is not a breach check or form validator.
Use Angular validators for application rules. Labels can be customized with
`promptLabel`, `weakLabel`, `mediumLabel`, `strongLabel`, `showLabel`, and `hideLabel`.
Input CSS variables apply; additional variables include `--av-password-weak`,
`--av-password-medium`, `--av-password-strong`, and `--av-password-invalid`.

## Button

Import `AvButton` from `avero-ui` and add it to your component's `imports`.

```html
<button avButton>Save</button>
<button avButton variant="secondary" avSize="sm">Cancel</button>
<button avButton variant="ghost" avSize="lg">More options</button>
<button avButton variant="danger" disabled>Delete</button>
<button avButton type="submit">Submit form</button>
```

`variant`: `primary` (default), `secondary`, `ghost`, `danger`.
`avSize`: `sm` (32px), `md` (40px, default), `lg` (48px).
The default `type` is `button`; set `submit` or `reset` for native form actions.
Native `disabled`, `[disabled]`, disabled fieldsets and `(click)` retain their behavior.
Styles are included automatically. Customize `--av-button-radius`,
`--av-button-focus`, `--av-button-disabled-opacity`, or variant tokens such as
`--av-button-primary-background`, `--av-button-primary-color`,
`--av-button-primary-border`, `--av-button-primary-hover` and
`--av-button-primary-active`. The same suffixes exist for every variant.

## Input

### Floating label

Add `AvFloatLabel` and `AvInput` to your component's `imports`:

```html
<av-float-label label="Email address">
  <input avInput type="email" placeholder=" " autocomplete="email" />
</av-float-label>
```

Wrap exactly one text-like input. Keep `placeholder=" "`: the native
`:placeholder-shown` state detects empty values, including programmatic form
updates and resets. The label floats on focus or when the field contains a value,
and returns inside when the empty field loses focus. Do not supply a visible
placeholder alongside the floating label. Input types without placeholder support
(such as date, time, and color) are not supported by this wrapper.
The label is associated with the input through native label nesting.
Animation respects `prefers-reduced-motion`. Existing `--av-input-*` colors apply.

Import `AvInput` from `avero-ui` and add it to your component's `imports`.

```html
<label for="name">Name</label>
<input avInput id="name" avSize="md" placeholder="Your name" />
<input avInput aria-label="Disabled example" disabled />
```

`avSize` accepts `sm` (32px), `md` (40px, default), and `lg` (48px).
Styles are included automatically. Native `size`, `disabled`, `[disabled]`,
and disabled fieldsets retain their browser behavior. Use this component on
text-like inputs (text, email, password, search, tel, url, number).
Colors and radius can be customized with the `--av-input-*` CSS variables
defined in `src/lib/input/input.scss`.

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 22.1.0.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the library, run:

```bash
ng build avero-ui
```

This command will compile your project, and the build artifacts will be placed in the `dist/` directory.

### Publishing the Library

Once the project is built, you can publish your library by following these steps:

1. Navigate to the `dist` directory:

   ```bash
   cd dist/avero-ui
   ```

2. Run the `npm publish` command to publish your library to the npm registry:
   ```bash
   npm publish
   ```

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Drawer

Import `AvDrawer` from `avero-ui` and add it to your standalone component imports.
Bind `visible` to a writable signal:

```html
<button (click)="visible.set(true)" aria-controls="details" [attr.aria-expanded]="visible()">
  Open details
</button>
<av-drawer inputId="details" header="Details" [(visible)]="visible" position="right">
  <p>Your content.</p>
  <ng-template #footer let-close="close">
    <button (click)="close()">Done</button>
  </ng-template>
</av-drawer>
```

`position`: `left` (default), `right`, `top`, `bottom`, or `full`.
`width` and `height` default to `320px`; side drawers fill the viewport height,
top/bottom drawers fill its width. `breakpoints` maps maximum viewport widths in px
to drawer widths, for example `{ '640px': '100vw' }`.

`modal`, `closable`, `closeOnEscape`, and `dismissableMask` default to `true`.
Use `header` or `ariaLabel` to name the drawer. Native modal focus management
contains keyboard focus; closing restores focus to the trigger. Set
`data-default-focus` on the desired initial control.

Templates: `#header`, `#content`, `#footer`, and `#headless`. Content, footer, and
headless templates receive `let-close="close"`. Events: `onShow`, `onHide`;
method: `close()`. Styles: `--av-drawer-background`, `--av-drawer-color`,
`--av-drawer-border`, `--av-drawer-padding`, and `--av-drawer-mask`.
See the playground at `/drawer` for interactive examples.

## DynamicDialog

Use `AvDialogService` to load a standalone Angular component in a dialog without
adding an outlet to the page. Provide the service locally to dispose all its open
dialogs when the page is destroyed.

```typescript
import { inject } from '@angular/core';
import { AvDialogService, AvDynamicDialogConfig, AvDynamicDialogRef } from 'avero-ui';

// In the caller (with providers: [AvDialogService]):
private readonly dialogs = inject(AvDialogService);

show() {
  const ref = this.dialogs.open(ProductPicker, {
    header: 'Choose a product',
    width: '640px',
    breakpoints: { '768px': '92vw' },
    data: { category: 'Workspace' },
    inputValues: { quantity: 2 },
  });
  ref.onClose.subscribe(result => console.log(result));
}

// In ProductPicker (which declares a quantity input):
readonly config = inject(AvDynamicDialogConfig<{ category: string }>);
readonly ref = inject(AvDynamicDialogRef<string>);
// this.ref.close('Selected product');
```

`open<Component, Data, Result>()` returns `AvDynamicDialogRef<Result>`.
`inputValues` uses public Angular input names, including aliases, and sets inputs
before initialization. Loaded components can inject the caller's scoped services.

Configuration supports `header`, `ariaLabel`, `inputId`, `width`, `breakpoints`,
`position`, `modal`, `closable`, `closeOnEscape`, `dismissableMask`, and
`maximizable`. Defaults match `AvDialog`, except that `modal` defaults to `true`.

`close(result?)` emits `onClose` once. Dismissal emits `undefined`; `destroy()`
disposes without emitting a result. Both paths emit `onDestroy` and complete the
observable streams. Views, child components and injectors are removed on disposal.
During SSR, `open()` returns an inert reference and creates no DOM; open dialogs
from browser interactions after hydration. Examples are available at `/dynamic-dialog`.

## Popover

Import `AvPopover` and add it to your component imports. Open it from an event:

```html
<button (click)="panel.toggle($event)">Project details</button>
<av-popover #panel ariaLabel="Project details" width="360px">
  <h3>Design workspace</h3>
  <p>Keep useful context close to its trigger.</p>
  <button (click)="panel.hide()">Done</button>
</av-popover>
```

Methods: `show(event, target?)`, `toggle(event, target?)`, `hide()`.
The optional `HTMLElement` target overrides `event.currentTarget`. `visible()` is
read-only; `onShow` and `onHide` report visibility changes. A `#content` template
can replace projected content and receives a `let-close="close"` callback.

Inputs: `inputId`, `ariaLabel` (Popover), `ariaLabelledBy`, `width` (320px),
`dismissable` (true), `closeOnEscape` (true), `focusOnShow` (true),
`showCloseIcon` (false), and `closeAriaLabel` (Close popover).

This is a non-modal dialog: the page remains interactive and Tab is not trapped.
Trigger ARIA attributes are set while open and restored on close. Use
`data-default-focus` to choose initial focus. Escape and panel actions restore
focus when it was inside the panel; outside dismissal does not steal focus.

The panel follows scrolling and resizing, flips above the trigger when needed,
and clamps to the viewport. Supported browsers use the native Popover top layer;
older browsers fall back to a fixed panel within the component's DOM ancestry.
Removing the trigger closes the panel. Destruction removes all tracking listeners.
Keep one popover outside repeated table rows and reuse it with different triggers.

Theme variables: `--av-popover-background`, `--av-popover-color`,
`--av-popover-border`, `--av-popover-radius`, `--av-popover-padding`.
Interactive examples are available at `/popover`.

## Tooltip

Import `AvTooltip` in your standalone component and attach it to a focusable element:

```html
<button avTooltip="Save your changes" tooltipPosition="top">Save</button>
<input aria-label="Email" avTooltip="Use your work email" tooltipEvent="focus" />
<button [avTooltip]="hint" [autoHide]="false">Status</button>
<ng-template #hint><strong>All changes saved</strong></ng-template>
```

`avTooltip` accepts text, a `TemplateRef`, or null. Text is escaped; empty content
hides the overlay. `tooltipPosition` accepts `top`, `bottom`, `left`, and `right`
(default). `tooltipEvent` is `hover` (default, also accessible through focus) or
`focus`. `showDelay` and `hideDelay` default to 0 milliseconds. `autoHide` defaults
to true; false allows the pointer to move onto the tooltip. `tooltipDisabled`
disables the hint without changing the element's disabled state. `tooltipOptions`
accepts these settings and overrides individual inputs for supplied keys.

Export as `avTooltip` to call `show()` or `hide()`. Escape dismisses a visible or
pending hint without moving focus. Existing `aria-describedby` IDs are preserved.
Templates should contain descriptive text only; use Popover for interactive
content. Tooltips supplement visible labels rather than replacing them.

The overlay follows scrolling and resizing, flips near viewport edges, and is
removed on destruction. It uses the native Popover top layer when available,
falling back to a fixed overlay. Set `--av-tooltip-background`, `--av-tooltip-color`,
`--av-tooltip-padding`, `--av-tooltip-radius`, and `--av-font-family` globally;
the panel is appended to the document body. Examples are available at `/tooltip`.

## FileUpload

Import `AvFileUpload` in your standalone component:

```html
<av-file-upload
  url="/api/upload"
  name="documents[]"
  [multiple]="true"
  accept="image/*,.pdf"
  [maxFileSize]="5000000"
  [fileLimit]="5"
  (onUpload)="uploaded($event)"
/>
```

`mode` is `advanced` (default, includes drag and drop) or `basic`. `auto` starts
uploading after selection. Configure `disabled`, `headers`, `withCredentials`,
`timeout` (ms), `chooseLabel`, `uploadLabel`, and `cancelLabel`. HTTP upload uses
multipart POST; do not manually set its Content-Type boundary. Supply your own
backend, including server-side validation and authorization.

`accept` supports comma-separated extensions, MIME types and MIME wildcards.
`maxFileSize` is in bytes; `fileLimit` limits pending files. Single-file mode holds
one pending file until removed or uploaded. Duplicate files are rejected by name,
size and last-modified time. Invalid files produce messages; valid files remain.

For custom transport, set `customUpload` and handle `uploadHandler`. Its
`AvFileUploadRequest` contains `files`, an abort `signal`, `progress(percent)`,
`complete(response?)`, and `error(message)` callbacks. Honor cancellation and call
complete or error to settle the request. Late callbacks after cancellation are ignored.

Methods: `choose()`, `upload()`, `remove(file)`, `clear()`, `formatSize(bytes)`.
`clear()` aborts an active request and clears pending/completed files. Read-only
signals: `files`, `uploadedFiles`, `uploading`, `progress`. Events: `onSelect`
(accepted files and currentFiles), `onRemove`, `onClear`, `onProgress`, `onUpload`
(files and response), and `onError` (files, message and optional HTTP status).
Failed uploads retain their queue for retry. Destruction cancels requests and
releases image preview URLs.

Templates: `#header`, `#content`, `#file`, `#empty`. Header/content context exposes
pending files implicitly, uploadedFiles, uploading, progress, chooseCallback,
uploadCallback, clearCallback and removeFileCallback(file). File templates receive
the file implicitly and removeCallback(file). The Choose button is the keyboard
alternative to dropping files; errors and progress have accessible announcements.

Theme with `--av-upload-background`, `--av-upload-color`, `--av-upload-border`,
`--av-upload-radius`, and `--av-upload-accent`. Playground examples at
`/file-upload` simulate upload locally and do not send files to any server.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

## Breadcrumb

Import `AvBreadcrumb` and `AvBreadcrumbItem` from `avero-ui`. Requires `@angular/router`.

```html
<av-breadcrumb [home]="home" [model]="items" ariaLabel="Page hierarchy" />
```

Items accept label, icon (application CSS class), ariaLabel, routerLink, queryParams,
fragment, url, target, disabled, visible and command. The last visible item is the
current page. Home is optional. Commands receive { originalEvent, item }, also
emitted through onItemClick. Disabled items are not interactive.

Use #item with the implicit item plus index and last to customize content inside
the built-in link/button; do not nest interactive elements. #separator replaces
the decorative separator. ariaLabelledBy can reference an existing heading.
The layout wraps on narrow screens. Theme with --av-breadcrumb-background,
--av-breadcrumb-border, --av-breadcrumb-radius, --av-breadcrumb-color and
--av-breadcrumb-current-color.

## ContextMenu

Import AvContextMenu and AvContextMenuItem from avero-ui.

```html
<div #target tabindex="0" aria-haspopup="menu">Right-click here</div>
<av-context-menu [target]="target" [model]="items" />
```

Inputs: model, target (HTMLElement), global, disabled, ariaLabel, inputId.
Use a stable unique inputId when rendering multiple menus with SSR.
Call show(MouseEvent | KeyboardEvent) for manual contextual selection and hide(true)
to dismiss with focus restoration. visible() is a readonly signal. Outputs:
onShow, onHide, onItemClick ({ originalEvent, item }).

Items support label, icon (CSS class), shortcut (display only), badge, items,
separator, disabled, visible, command, routerLink, url and target.
The #item template receives the implicit item and supplies non-interactive
content inside the built-in menuitem.

Targets automatically support right-click, Shift+F10 and the Context Menu key.
Provide a focusable target and aria-haspopup="menu". Arrow keys, Home/End,
Enter/Space, Escape, Tab and label-prefix search are supported.
Submenus open on hover or activation. Native popover top-layer rendering avoids
ancestor clipping where available; fixed positioning is the fallback.
Outside pointer/focus, page scrolling and resizing dismiss the menu.
Global mode is opt-in. Scope it carefully so ordinary browser context menus
remain available where appropriate.

Theme with --av-context-menu-background, --av-context-menu-color,
--av-context-menu-border, --av-context-menu-radius and --av-context-menu-hover.

## Dock

Import `AvDock`, `AvDockItem` and `AvDockPosition` from `avero-ui`.

```html
<av-dock [model]="items" position="bottom" ariaLabel="Applications">
  <ng-template #item let-item let-index="index">
    <span aria-hidden="true" [class]="item.icon"></span>
  </ng-template>
</av-dock>
```

Items require `label` and optionally accept `icon` (CSS class), `command`,
`disabled`, `visible`, `routerLink`, `queryParams`, `fragment`, `url` and `target`.
`onItemClick` emits `{ originalEvent, item }`. Positions: bottom (default), top,
left and right. The dock aligns inside its own layout box, without a fixed overlay.
Set its height in an application container to position it along an edge.
`magnification` defaults to true and can be disabled.

Accessibility: name the menu with `ariaLabel` or `ariaLabelledBy`. Visible labels
remain alongside custom icons. Templates must contain only non-interactive content.
One roving Tab stop, orientation-aware arrow keys, Home/End and Enter/Space support
keyboard operation; Tab leaves normally. Disabled items are skipped and cannot
activate, hidden items are omitted, and focus recovers if the active item is removed.
Targets are at least 64px. Reduced-motion and forced-colors preferences are supported.
Verify contrast and accessible names when customizing the theme or templates.

Theme variables: `--av-dock-background`, `--av-dock-border`, `--av-dock-radius`,
`--av-dock-color`, `--av-dock-hover`, `--av-dock-focus`.

## Menu

Import `AvMenu` and `AvMenuItem` from `avero-ui`. Use `[model]="items"` for a
static menu or `[popup]="true"` with `menu.toggle(event)` / `menu.show(event)`
for an anchored popup. `hide(restoreFocus?)` closes it; `visible()` reports its
state. Outputs: `onShow`, `onHide`, `onItemClick` (`{ originalEvent, item }`).

Items support label, icon (CSS class), badge, shortcut (display only), separator,
disabled, visible, command, routerLink, queryParams, fragment, url and target.
Use `items` for one level of labeled groups. Name the menu with `ariaLabel` or
`ariaLabelledBy`; `inputId` identifies the menu for trigger relationships.
Templates `#item` and `#submenuheader` receive the item. `#start` and `#end`
provide content outside the menu. Keep item/group templates non-interactive.

Up/Down, Home/End, typeahead and Enter/Space provide keyboard navigation.
Disabled actions are skipped. Popup Escape/selection returns focus; Tab closes
and continues from the trigger. Outside click/focus dismisses without restoring
focus. Trigger ARIA attributes are managed while open and restored on close;
set aria-haspopup="menu" and bind aria-expanded/aria-controls in your template
so the relationship is exposed before first use. Menu targets are at least 44px.

Theme variables: `--av-menu-background`, `--av-menu-color`, `--av-menu-border`,
`--av-menu-radius`, `--av-menu-hover`, `--av-menu-focus`. Preserve contrast when
customizing colors, and provide meaningful labels for actions and groups.

## Message

Import AvMessage from avero-ui to display inline feedback.

```html
<av-message severity="success">Success: changes saved.</av-message>
<av-message severity="error" variant="simple" avSize="sm">
  Error: username is required.
</av-message>
```

Inputs: severity (success, info, warn, error, secondary, contrast), variant
(filled, outlined, simple), avSize (sm, md, lg), text, icon (CSS class) and
messageRole (alert, status, none). Defaults are info, filled and md.
Projected content and text are both rendered; #icon replaces the decorative icon.

Errors default to alert and other severities to status. Use messageRole="none"
for static content or within an existing live region. Put meaning in the message
text, and use aria-describedby on inputs to associate validation feedback.
Theme with --av-message-color, --av-message-background, --av-message-border and
--av-message-radius.

## Toast

Mount AvToast in your application shell and inject AvToastService into callers.

```html
<av-toast position="top-right" />
```

```typescript
toast.add({ severity: 'success', summary: 'Saved', detail: 'Changes saved.', life: 5000 });
toast.addAll([{ summary: 'One' }, { summary: 'Two', sticky: true }]);
toast.clear();
```

Use one mounted outlet per key and the same service instance for callers and
outlets. Messages sent before mounting are not queued. Inputs: key, position,
life, closeAriaLabel. Position supports top-left/center/right, bottom-left/center/right
and center. Message fields: key, severity, summary, detail, life, sticky,
closable and data. clear(key) clears one channel; clear() clears all.
onClose emits { message, reason } with close, timeout or clear.

#message and #headless templates receive the message and closeFn callback.
Headless templates supply their own accessible close action. Hover and focus
independently pause the remaining lifetime. Use sticky for important content.
Errors use alert; other severities use status. Opening does not steal focus.
Timers and subscriptions are removed on destruction; notifications run only
in the browser. The native popover top layer avoids clipping where supported,
with a fixed-position fallback. Reduced motion is respected.
Theme using --av-toast-width, --av-toast-z-index (fallback), and Message variables.
