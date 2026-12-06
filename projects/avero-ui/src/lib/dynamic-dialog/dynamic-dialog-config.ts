import type { AvDialogPosition } from 'avero-ui/dialog';

/** Injectable configuration, scoped to one dynamic dialog. */
export class AvDynamicDialogConfig<D = unknown> {
  data?: D;
  /** Public Angular input names (including aliases) mapped to their initial values. */
  inputValues?: Record<string, unknown>;
  header?: string;
  ariaLabel?: string;
  inputId?: string;
  width?: string;
  breakpoints?: Record<string, string>;
  position?: AvDialogPosition;
  modal?: boolean;
  closable?: boolean;
  closeOnEscape?: boolean;
  dismissableMask?: boolean;
  maximizable?: boolean;
}
