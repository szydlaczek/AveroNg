import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  Directive,
  inject,
  TemplateRef,
} from '@angular/core';

@Directive({ selector: 'ng-template[avToolbarStart]', standalone: true })
export class AvToolbarStart {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Directive({ selector: 'ng-template[avToolbarCenter]', standalone: true })
export class AvToolbarCenter {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Directive({ selector: 'ng-template[avToolbarEnd]', standalone: true })
export class AvToolbarEnd {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Component({
  selector: 'av-toolbar',
  standalone: true,
  imports: [NgTemplateOutlet],
  template: `
    @if (start(); as template) {
      <div class="start"><ng-container [ngTemplateOutlet]="template" /></div>
    }
    @if (center(); as template) {
      <div class="center"><ng-container [ngTemplateOutlet]="template" /></div>
    }
    <ng-content />
    @if (end(); as template) {
      <div class="end"><ng-container [ngTemplateOutlet]="template" /></div>
    }
  `,
  styleUrl: './toolbar.scss',
  host: { role: 'toolbar' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvToolbar {
  private readonly startDirective = contentChild(AvToolbarStart, { descendants: false });
  private readonly centerDirective = contentChild(AvToolbarCenter, { descendants: false });
  private readonly endDirective = contentChild(AvToolbarEnd, { descendants: false });
  private readonly startTemplate = contentChild<TemplateRef<unknown>>('start', {
    descendants: false,
  });
  private readonly centerTemplate = contentChild<TemplateRef<unknown>>('center', {
    descendants: false,
  });
  private readonly endTemplate = contentChild<TemplateRef<unknown>>('end', { descendants: false });
  protected readonly start = computed(
    () => this.startDirective()?.template ?? this.startTemplate(),
  );
  protected readonly center = computed(
    () => this.centerDirective()?.template ?? this.centerTemplate(),
  );
  protected readonly end = computed(() => this.endDirective()?.template ?? this.endTemplate());
}
