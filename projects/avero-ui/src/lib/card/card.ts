import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  Directive,
  inject,
  input,
  TemplateRef,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

@Directive({ selector: 'ng-template[avCardHeader]', standalone: true })
export class AvCardHeader {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}
@Directive({ selector: 'ng-template[avCardTitle]', standalone: true })
export class AvCardTitle {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}
@Directive({ selector: 'ng-template[avCardSubtitle]', standalone: true })
export class AvCardSubtitle {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}
@Directive({ selector: 'ng-template[avCardFooter]', standalone: true })
export class AvCardFooter {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}

@Component({
  selector: 'av-card',
  standalone: true,
  imports: [NgTemplateOutlet],
  templateUrl: './card.html',
  styleUrl: './card.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvCard {
  readonly header = input('');
  readonly subHeader = input('');
  readonly headingLevel = input(3);
  protected readonly level = computed(() =>
    Math.max(1, Math.min(6, Math.trunc(this.headingLevel()) || 3)),
  );
  protected readonly headerTemplate = contentChild(AvCardHeader, { descendants: false });
  protected readonly titleTemplate = contentChild(AvCardTitle, { descendants: false });
  protected readonly subtitleTemplate = contentChild(AvCardSubtitle, { descendants: false });
  protected readonly footerTemplate = contentChild(AvCardFooter, { descendants: false });
}
