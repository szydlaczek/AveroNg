import { AvIdGenerator } from 'avero-ui/core';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  InjectionToken,
  OnInit,
  Type,
  ViewChild,
  ViewContainerRef,
} from '@angular/core';
import { AvDialog } from 'avero-ui/dialog';
import { AvDynamicDialogConfig } from './dynamic-dialog-config';
import { AvDynamicDialogRef } from './dynamic-dialog-ref';

export const AV_DYNAMIC_DIALOG_CONTENT = new InjectionToken<Type<unknown>>(
  'Dynamic dialog content',
);

/** Internal host created by AvDialogService; no outlet is required in the caller. */
@Component({
  selector: 'av-dynamic-dialog',
  imports: [AvDialog],
  styles: `
    :host {
      font-family: var(--av-font-family, 'Inter', 'Segoe UI', sans-serif);
    }
  `,
  template: `
    <av-dialog
      [visible]="true"
      [inputId]="config.inputId ?? defaultId"
      [header]="config.header ?? ''"
      [ariaLabel]="config.ariaLabel"
      [width]="config.width ?? '480px'"
      [breakpoints]="config.breakpoints ?? emptyBreakpoints"
      [position]="config.position ?? 'center'"
      [modal]="config.modal ?? true"
      [closable]="config.closable ?? true"
      [closeOnEscape]="config.closeOnEscape ?? true"
      [dismissableMask]="config.dismissableMask ?? false"
      [maximizable]="config.maximizable ?? false"
      (onHide)="ref.close()"
      ><ng-container #content
    /></av-dialog>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvDynamicDialog implements OnInit {
  protected readonly defaultId = inject(AvIdGenerator).next('av-dynamic-dialog');
  protected readonly emptyBreakpoints = {};
  protected readonly config = inject(AvDynamicDialogConfig);
  protected readonly ref = inject(AvDynamicDialogRef);
  private readonly component = inject(AV_DYNAMIC_DIALOG_CONTENT);
  @ViewChild('content', { read: ViewContainerRef, static: true })
  private content!: ViewContainerRef;

  ngOnInit(): void {
    const child = this.content.createComponent(this.component);
    for (const [name, value] of Object.entries(this.config.inputValues ?? {})) {
      child.setInput(name, value);
    }
  }
}
