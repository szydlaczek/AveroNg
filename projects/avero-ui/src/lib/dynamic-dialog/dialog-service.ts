import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ApplicationRef,
  ComponentRef,
  createComponent,
  DestroyRef,
  EnvironmentInjector,
  inject,
  Injectable,
  Injector,
  PLATFORM_ID,
  Type,
} from '@angular/core';
import { AV_DYNAMIC_DIALOG_CONTENT, AvDynamicDialog } from './dynamic-dialog';
import { AvDynamicDialogConfig } from './dynamic-dialog-config';
import { AvDynamicDialogRef } from './dynamic-dialog-ref';

/** Provide locally for automatic disposal when a page or feature is destroyed. */
@Injectable({ providedIn: 'root' })
export class AvDialogService {
  private readonly app = inject(ApplicationRef);
  private readonly environment = inject(EnvironmentInjector);
  private readonly injector = inject(Injector);
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly refs = new Set<{ destroy(): void }>();
  private destroyed = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      // Dispose the topmost dialog first so native focus restoration unwinds correctly.
      [...this.refs].reverse().forEach((ref) => ref.destroy());
    });
  }

  open<C, D = unknown, R = unknown>(
    component: Type<C>,
    config: AvDynamicDialogConfig<D> = {},
  ): AvDynamicDialogRef<R> {
    if (this.destroyed) throw new Error('Cannot open a dialog from a destroyed AvDialogService.');
    let host: ComponentRef<AvDynamicDialog> | undefined;
    let element: HTMLElement | undefined;
    let childInjector: ReturnType<typeof Injector.create> | undefined;
    const ref = new AvDynamicDialogRef<R>(() => {
      this.refs.delete(ref);
      if (host) {
        this.app.detachView(host.hostView);
        host.destroy();
      }
      element?.remove();
      childInjector?.destroy();
    });
    this.refs.add(ref);
    // Opening during SSR is inert; browser interaction can open a fresh dialog after hydration.
    if (!this.browser) return ref;
    try {
      childInjector = Injector.create({
        parent: this.injector,
        providers: [
          { provide: AvDynamicDialogConfig, useValue: { ...config } },
          { provide: AvDynamicDialogRef, useValue: ref },
          { provide: AV_DYNAMIC_DIALOG_CONTENT, useValue: component },
        ],
      });
      element = this.document.createElement('av-dynamic-dialog');
      this.document.body.appendChild(element);
      host = createComponent(AvDynamicDialog, {
        hostElement: element,
        environmentInjector: this.environment,
        elementInjector: childInjector,
      });
      this.app.attachView(host.hostView);
      host.changeDetectorRef.detectChanges();
      return ref;
    } catch (error) {
      ref.destroy();
      throw error;
    }
  }
}
