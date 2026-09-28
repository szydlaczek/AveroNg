import {
  ApplicationRef,
  Component,
  inject,
  Injectable,
  input,
  OnDestroy,
  OnInit,
  PLATFORM_ID,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvDialogService } from './dialog-service';
import { AvDynamicDialogConfig } from './dynamic-dialog-config';
import { AvDynamicDialogRef } from './dynamic-dialog-ref';

@Injectable()
class PageContext {
  name = 'Page context';
}

@Component({
  template: `<input data-default-focus aria-label="Name" [value]="name()" />
    <p>{{ config.data?.message }} {{ context.name }}</p>
    <button class="choose" (click)="ref.close(name())">Choose</button>`,
})
class Content implements OnInit, OnDestroy {
  readonly name = input.required<string>({ alias: 'displayName' });
  readonly config = inject(AvDynamicDialogConfig<{ message: string }>);
  readonly ref = inject(AvDynamicDialogRef<string>);
  readonly context = inject(PageContext);
  static initialNames: string[] = [];
  static destroyed = 0;
  ngOnInit() {
    Content.initialNames.push(this.name());
  }
  ngOnDestroy() {
    Content.destroyed++;
  }
}

@Component({ providers: [AvDialogService, PageContext], template: '' })
class Page {
  readonly dialogs = inject(AvDialogService);
}

@Component({ template: '' })
class BrokenContent {
  constructor() {
    throw new Error('Content construction failed');
  }
}

describe('AvDialogService', () => {
  const originals = ['show', 'showModal', 'close'].map(
    (name) => [name, Object.getOwnPropertyDescriptor(HTMLDialogElement.prototype, name)] as const,
  );
  beforeEach(() => {
    for (const name of ['show', 'showModal'] as const) {
      HTMLDialogElement.prototype[name] = vi.fn(function (this: HTMLDialogElement) {
        this.open = true;
      });
    }
    HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
      this.open = false;
    });
    Content.initialNames = [];
    Content.destroyed = 0;
    TestBed.configureTestingModule({ imports: [Page, Content, BrokenContent] });
  });
  afterEach(() => {
    TestBed.resetTestingModule();
    for (const [name, descriptor] of originals) {
      if (descriptor) Object.defineProperty(HTMLDialogElement.prototype, name, descriptor);
      else Reflect.deleteProperty(HTMLDialogElement.prototype, name);
    }
    document.querySelectorAll('.test-trigger').forEach((element) => element.remove());
  });

  async function setup() {
    const fixture = TestBed.createComponent(Page);
    await fixture.whenStable();
    const trigger = document.createElement('button');
    trigger.className = 'test-trigger';
    document.body.appendChild(trigger);
    trigger.focus();
    const ref = fixture.componentInstance.dialogs.open<Content, { message: string }, string>(
      Content,
      {
        header: 'Select a name',
        width: '600px',
        maximizable: true,
        data: { message: 'Welcome' },
        inputValues: { displayName: 'Alex' },
      },
    );
    await fixture.whenStable();
    return {
      fixture,
      ref,
      trigger,
      dialog: document.querySelector<HTMLDialogElement>('av-dynamic-dialog dialog')!,
    };
  }

  it('injects page context and config, sets aliased required inputs before init, and returns a result', async () => {
    const { fixture, ref, dialog, trigger } = await setup();
    const results: (string | undefined)[] = [];
    const completed = vi.fn();
    ref.onClose.subscribe({ next: (value) => results.push(value), complete: completed });
    expect(dialog.open).toBe(true);
    expect(dialog.style.width).toBe('600px');
    expect(dialog.textContent).toContain('Welcome Page context');
    expect(Content.initialNames).toEqual(['Alex']);
    expect(document.activeElement).toBe(dialog.querySelector('input'));
    dialog.querySelector<HTMLButtonElement>('.choose')!.click();
    await fixture.whenStable();
    expect(results).toEqual(['Alex']);
    expect(completed).toHaveBeenCalledOnce();
    expect(Content.destroyed).toBe(1);
    expect(document.querySelector('av-dynamic-dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
    ref.close('Ignored');
    expect(results).toEqual(['Alex']);
  });

  it('treats Escape and the close button as dismissal without a result', async () => {
    const { fixture, ref, dialog } = await setup();
    const closed = vi.fn();
    ref.onClose.subscribe(closed);
    dialog.dispatchEvent(new Event('cancel', { cancelable: true }));
    await fixture.whenStable();
    expect(closed).toHaveBeenCalledExactlyOnceWith(undefined);
    expect(document.querySelector('av-dynamic-dialog')).toBeNull();
    const second = fixture.componentInstance.dialogs.open(Content, {
      inputValues: { displayName: 'Sam' },
    });
    const secondClosed = vi.fn();
    second.onClose.subscribe(secondClosed);
    await fixture.whenStable();
    document.querySelector<HTMLButtonElement>('[aria-label="Close dialog"]')!.click();
    await fixture.whenStable();
    expect(secondClosed).toHaveBeenCalledExactlyOnceWith(undefined);
  });

  it('disposes without a result and removes attached application views', async () => {
    const { fixture, ref } = await setup();
    const count = TestBed.inject(ApplicationRef).viewCount;
    const closed = vi.fn();
    const destroyed = vi.fn();
    const completed = vi.fn();
    ref.onClose.subscribe({ next: closed, complete: completed });
    ref.onDestroy.subscribe(destroyed);
    ref.destroy();
    ref.destroy();
    await fixture.whenStable();
    expect(closed).not.toHaveBeenCalled();
    expect(completed).toHaveBeenCalledOnce();
    expect(destroyed).toHaveBeenCalledOnce();
    expect(TestBed.inject(ApplicationRef).viewCount).toBe(count - 1);
    expect(Content.destroyed).toBe(1);
  });

  it('isolates multiple dialogs and cleans them up with the page provider', async () => {
    const { fixture, ref } = await setup();
    const service = fixture.componentInstance.dialogs;
    const second = service.open(Content, { header: 'Second', inputValues: { displayName: 'Sam' } });
    await fixture.whenStable();
    expect(document.querySelectorAll('av-dynamic-dialog')).toHaveLength(2);
    expect(Content.initialNames).toEqual(['Alex', 'Sam']);
    const destroyed = vi.fn();
    ref.onDestroy.subscribe(destroyed);
    second.onDestroy.subscribe(destroyed);
    fixture.destroy();
    expect(document.querySelectorAll('av-dynamic-dialog')).toHaveLength(0);
    expect(Content.destroyed).toBe(2);
    expect(destroyed).toHaveBeenCalledTimes(2);
    expect(() => service.open(Content)).toThrow('destroyed AvDialogService');
  });

  it('cleans up if content construction fails', async () => {
    const fixture = TestBed.createComponent(Page);
    await fixture.whenStable();
    const app = TestBed.inject(ApplicationRef);
    const count = app.viewCount;
    expect(() => fixture.componentInstance.dialogs.open(BrokenContent)).toThrow(
      'Content construction failed',
    );
    expect(app.viewCount).toBe(count);
    expect(document.querySelector('av-dynamic-dialog')).toBeNull();
  });

  it('does not create DOM or content on the server', () => {
    TestBed.overrideProvider(PLATFORM_ID, { useValue: 'server' });
    const service = TestBed.inject(AvDialogService);
    const ref = service.open(BrokenContent);
    expect(document.querySelector('av-dynamic-dialog')).toBeNull();
    ref.destroy();
  });
});
