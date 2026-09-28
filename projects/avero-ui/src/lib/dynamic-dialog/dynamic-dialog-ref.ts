import { Subject } from 'rxjs';

/** Injectable handle for returning a result or disposing of an open dialog. */
export class AvDynamicDialogRef<R = unknown> {
  private readonly closed = new Subject<R | undefined>();
  private readonly destroyed = new Subject<void>();
  readonly onClose = this.closed.asObservable();
  readonly onDestroy = this.destroyed.asObservable();
  private finished = false;

  constructor(private readonly dispose: () => void = () => {}) {}

  close(result?: R): void {
    this.finish(true, result);
  }

  /** Dispose without delivering a result. Both observable streams complete. */
  destroy(): void {
    this.finish(false);
  }

  private finish(emitResult: boolean, result?: R): void {
    if (this.finished) return;
    this.finished = true;
    try {
      this.dispose();
    } finally {
      if (emitResult) this.closed.next(result);
      this.closed.complete();
      this.destroyed.next();
      this.destroyed.complete();
    }
  }
}
