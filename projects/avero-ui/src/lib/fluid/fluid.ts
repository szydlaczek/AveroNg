import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  Directive,
  inject,
  InjectionToken,
  input,
  Signal,
} from '@angular/core';

const FLUID_CONTEXT = new InjectionToken<Signal<boolean>>('Avero fluid context');

/** Makes supported descendant controls fill their containing block. */
@Component({
  selector: 'av-fluid',
  standalone: true,
  template: '<ng-content />',
  styles: ':host { display: block; min-width: 0; }',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [{ provide: FLUID_CONTEXT, useFactory: () => inject(AvFluid).fluid }],
})
export class AvFluid {
  readonly fluid = input(true, { transform: booleanAttribute });
}

/** Shared host directive for controls supporting the fluid input. */
@Directive({
  standalone: true,
  // A composite control owns its internal layout; do not stretch internal buttons.
  providers: [{ provide: FLUID_CONTEXT, useFactory: () => () => false }],
  host: {
    '[style.width]': 'width()',
    '[style.max-width]': 'expanded() ? "none" : null',
    '[style.min-width]': 'expanded() ? "0" : null',
    '[style.box-sizing]': 'expanded() ? "border-box" : null',
    '[attr.data-av-fluid]': 'expanded() ? "true" : null',
  },
})
export class AvFluidControl {
  readonly fluid = input<boolean | undefined, unknown>(undefined, {
    transform: (value) => (value == null ? undefined : booleanAttribute(value)),
  });
  private readonly parent = inject(FLUID_CONTEXT, { optional: true, skipSelf: true });
  readonly expanded = computed(() => this.fluid() ?? this.parent?.() ?? false);
  protected readonly width = computed(() =>
    this.expanded() ? '100%' : this.fluid() === false ? 'auto' : null,
  );
}
