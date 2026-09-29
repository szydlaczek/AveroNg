import { DOCUMENT, isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  PLATFORM_ID,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import { AvButton } from '../button/button';

export interface AvFileSelectEvent {
  originalEvent: Event;
  files: File[];
  currentFiles: File[];
}
export interface AvFileUploadEvent {
  files: File[];
  response: unknown;
}
export interface AvFileUploadError {
  files: File[];
  message: string;
  status?: number;
}
export interface AvFileUploadRequest {
  files: File[];
  signal: AbortSignal;
  progress: (percent: number) => void;
  complete: (response?: unknown) => void;
  error: (message: string) => void;
}

@Component({
  selector: 'av-file-upload',
  exportAs: 'avFileUpload',
  imports: [NgTemplateOutlet, AvButton],
  templateUrl: './file-upload.html',
  styleUrl: './file-upload.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvFileUpload {
  readonly mode = input<'basic' | 'advanced'>('advanced');
  readonly name = input('files[]');
  readonly url = input('');
  readonly multiple = input(false);
  readonly accept = input('');
  readonly maxFileSize = input<number | null>(null);
  readonly fileLimit = input<number | null>(null);
  readonly disabled = input(false);
  readonly auto = input(false);
  readonly customUpload = input(false);
  readonly headers = input<Record<string, string>>({});
  readonly withCredentials = input(false);
  readonly timeout = input(0);
  readonly chooseLabel = input('Choose files');
  readonly uploadLabel = input('Upload');
  readonly cancelLabel = input('Cancel');
  readonly onSelect = output<AvFileSelectEvent>();
  readonly onRemove = output<File>();
  readonly onClear = output<void>();
  readonly onUpload = output<AvFileUploadEvent>();
  readonly onError = output<AvFileUploadError>();
  readonly onProgress = output<number>();
  readonly uploadHandler = output<AvFileUploadRequest>();
  private readonly queue = signal<File[]>([]);
  readonly files = this.queue.asReadonly();
  private readonly completed = signal<File[]>([]);
  readonly uploadedFiles = this.completed.asReadonly();
  private readonly busy = signal(false);
  readonly uploading = this.busy.asReadonly();
  private readonly percentage = signal(0);
  readonly progress = this.percentage.asReadonly();
  protected readonly errors = signal<string[]>([]);
  protected readonly dragging = signal(false);
  protected readonly totalSize = computed(() =>
    this.files().reduce((sum, file) => sum + file.size, 0),
  );
  protected readonly headerTemplate = contentChild<TemplateRef<unknown>>('header');
  protected readonly contentTemplate = contentChild<TemplateRef<unknown>>('content');
  protected readonly fileTemplate = contentChild<TemplateRef<unknown>>('file');
  protected readonly emptyTemplate = contentChild<TemplateRef<unknown>>('empty');
  protected readonly context = computed(() => ({
    $implicit: this.files(),
    uploadedFiles: this.uploadedFiles(),
    uploading: this.uploading(),
    progress: this.progress(),
    chooseCallback: this.chooseAction,
    uploadCallback: this.uploadAction,
    clearCallback: this.clearAction,
    removeFileCallback: this.removeAction,
  }));
  protected readonly chooseAction = () => this.choose();
  protected readonly uploadAction = () => this.upload();
  protected readonly clearAction = () => this.clear();
  protected readonly removeAction = (file: File) => this.remove(file);
  private readonly picker = viewChild<ElementRef<HTMLInputElement>>('picker');
  private readonly document = inject(DOCUMENT);
  private readonly browser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly previews = new Map<File, string>();
  private request?: XMLHttpRequest;
  private controller?: AbortController;
  private generation = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.abort();
      this.releasePreviews();
    });
  }

  choose(): void {
    if (!this.disabled() && !this.uploading()) this.picker()?.nativeElement.click();
  }

  protected picked(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.select(Array.from(input.files ?? []), event);
    input.value = '';
  }

  protected dragOver(event: DragEvent): void {
    event.preventDefault();
    if (!this.disabled() && !this.uploading()) {
      this.dragging.set(true);
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    }
  }
  protected dragLeave(event: DragEvent): void {
    if (
      !(event.relatedTarget instanceof Node) ||
      !(event.currentTarget as HTMLElement).contains(event.relatedTarget)
    )
      this.dragging.set(false);
  }
  protected drop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.select(Array.from(event.dataTransfer?.files ?? []), event);
  }

  private select(candidates: File[], event: Event): void {
    if (this.disabled() || this.uploading() || !candidates.length) return;
    const queue = [...this.files()];
    const accepted: File[] = [];
    const errors: string[] = [];
    const limit = this.multiple() ? this.fileLimit() : Math.min(1, this.fileLimit() ?? 1);
    for (const file of candidates) {
      if (!this.matches(file)) {
        errors.push(`${file.name}: file type is not allowed.`);
        continue;
      }
      if (this.maxFileSize() != null && file.size > this.maxFileSize()!) {
        errors.push(`${file.name}: exceeds ${this.formatSize(this.maxFileSize()!)}.`);
        continue;
      }
      if (
        queue.some(
          (item) =>
            item.name === file.name &&
            item.size === file.size &&
            item.lastModified === file.lastModified,
        )
      ) {
        errors.push(`${file.name}: already selected.`);
        continue;
      }
      if (limit != null && queue.length >= limit) {
        errors.push(`${file.name}: maximum ${limit} pending file(s).`);
        continue;
      }
      queue.push(file);
      accepted.push(file);
      if (
        file.type.startsWith('image/') &&
        file.type !== 'image/svg+xml' &&
        typeof URL.createObjectURL === 'function'
      )
        this.previews.set(file, URL.createObjectURL(file));
    }
    this.errors.set(errors);
    this.queue.set(queue);
    this.percentage.set(0);
    this.onSelect.emit({ originalEvent: event, files: accepted, currentFiles: [...queue] });
    if (this.auto() && accepted.length) this.upload();
  }

  private matches(file: File): boolean {
    const types = this.accept()
      .split(',')
      .map((value) => value.trim().toLowerCase())
      .filter(Boolean);
    return (
      !types.length ||
      types.some((type) =>
        type.startsWith('.')
          ? file.name.toLowerCase().endsWith(type)
          : type.endsWith('/*')
            ? file.type.toLowerCase().startsWith(type.slice(0, -1))
            : file.type.toLowerCase() === type,
      )
    );
  }

  remove(file: File): void {
    if (this.disabled() || this.uploading() || !this.files().includes(file)) return;
    this.queue.update((files) => files.filter((item) => item !== file));
    this.releasePreview(file);
    this.onRemove.emit(file);
  }

  clear(): void {
    if (this.disabled()) return;
    this.abort();
    this.queue.set([]);
    this.completed.set([]);
    this.errors.set([]);
    this.percentage.set(0);
    this.dragging.set(false);
    this.releasePreviews();
    if (this.picker()) this.picker()!.nativeElement.value = '';
    this.onClear.emit();
  }

  upload(): void {
    if (!this.browser || this.disabled() || this.uploading() || !this.files().length) return;
    const files = [...this.files()];
    this.errors.set([]);
    if (!this.customUpload() && !this.url()) {
      this.fail(files, 'Configure an upload URL or enable customUpload.');
      return;
    }
    const generation = ++this.generation;
    this.controller = new AbortController();
    this.busy.set(true);
    this.percentage.set(0);
    const active = () => this.generation === generation && this.uploading();
    const progress = (value: number) => {
      if (active() && Number.isFinite(value)) {
        const percent = Math.max(0, Math.min(100, Math.round(value)));
        this.percentage.set(percent);
        this.onProgress.emit(percent);
      }
    };
    const complete = (response?: unknown) => {
      if (!active()) return;
      this.request = undefined;
      this.controller = undefined;
      this.busy.set(false);
      this.percentage.set(100);
      this.queue.set([]);
      this.completed.update((items) => [...items, ...files]);
      files.forEach((file) => this.releasePreview(file));
      this.onUpload.emit({ files, response });
    };
    const error = (message: string, status?: number) => {
      if (!active()) return;
      this.request = undefined;
      this.controller = undefined;
      this.busy.set(false);
      this.fail(files, message, status);
    };
    if (this.customUpload()) {
      this.uploadHandler.emit({ files, signal: this.controller.signal, progress, complete, error });
      return;
    }
    try {
      const xhr = new this.document.defaultView!.XMLHttpRequest();
      this.request = xhr;
      xhr.open('POST', this.url());
      xhr.withCredentials = this.withCredentials();
      xhr.timeout = Math.max(0, this.timeout());
      for (const [key, value] of Object.entries(this.headers())) xhr.setRequestHeader(key, value);
      xhr.upload.onprogress = (event) => {
        if (event.lengthComputable) progress((event.loaded / event.total) * 100);
      };
      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) complete(xhr.response);
        else error(`Upload failed (HTTP ${xhr.status}).`, xhr.status);
      };
      xhr.onerror = () => error('Network error. Please try again.');
      xhr.ontimeout = () => error('Upload timed out. Please try again.');
      xhr.onabort = () => error('Upload cancelled.');
      const data = new this.document.defaultView!.FormData();
      files.forEach((file) => data.append(this.name(), file, file.name));
      xhr.send(data);
    } catch (cause) {
      this.request?.abort();
      error(cause instanceof Error ? cause.message : 'Could not start upload.');
    }
  }

  private fail(files: File[], message: string, status?: number): void {
    this.errors.set([message]);
    this.onError.emit({ files, message, status });
  }
  private abort(): void {
    ++this.generation;
    this.controller?.abort();
    this.controller = undefined;
    const request = this.request;
    this.request = undefined;
    request?.abort();
    this.busy.set(false);
  }
  protected preview(file: File): string | undefined {
    return this.previews.get(file);
  }
  private releasePreview(file: File): void {
    const url = this.previews.get(file);
    if (url) URL.revokeObjectURL(url);
    this.previews.delete(file);
  }
  private releasePreviews(): void {
    for (const file of this.previews.keys()) this.releasePreview(file);
  }
  formatSize(bytes: number): string {
    return bytes < 1024
      ? `${bytes} B`
      : bytes < 1048576
        ? `${(bytes / 1024).toFixed(1)} KB`
        : `${(bytes / 1048576).toFixed(1)} MB`;
  }
}
