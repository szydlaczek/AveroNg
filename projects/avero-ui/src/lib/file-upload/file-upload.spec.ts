import { TestBed } from '@angular/core/testing';
import { AvFileUpload, AvFileUploadRequest } from './file-upload';

describe('AvFileUpload', () => {
  beforeEach(() => TestBed.configureTestingModule({ imports: [AvFileUpload] }));
  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });
  async function setup(inputs: Record<string, unknown> = {}) {
    const fixture = TestBed.createComponent(AvFileUpload);
    for (const [key, value] of Object.entries(inputs)) fixture.componentRef.setInput(key, value);
    await fixture.whenStable();
    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    const select = async (...files: File[]) => {
      Object.defineProperty(input, 'files', { value: files, configurable: true });
      input.dispatchEvent(new Event('change', { bubbles: true }));
      await fixture.whenStable();
    };
    return { fixture, component: fixture.componentInstance, select, input };
  }
  const file = (name: string, size = 4, type = 'text/plain') =>
    new File(['x'.repeat(size)], name, { type, lastModified: 1 });

  it('validates types, sizes, duplicates and pending count without discarding valid files', async () => {
    const { fixture, component, select } = await setup({
      multiple: true,
      accept: '.txt,image/*',
      maxFileSize: 10,
      fileLimit: 2,
    });
    const first = file('first.TXT');
    const second = file('second.txt');
    await select(
      first,
      file('bad.pdf', 4, 'application/pdf'),
      file('large.txt', 11),
      first,
      second,
      file('third.txt'),
    );
    expect(component.files()).toEqual([first, second]);
    expect(fixture.nativeElement.querySelectorAll('[role="alert"] li')).toHaveLength(4);
    component.remove(first);
    expect(component.files()).toEqual([second]);
    component.clear();
    expect(component.files()).toEqual([]);
  });

  it('enforces single selection and ignores selection while disabled', async () => {
    const { fixture, component, select } = await setup();
    await select(file('a.txt'), file('b.txt'));
    expect(component.files()).toHaveLength(1);
    component.clear();
    fixture.componentRef.setInput('disabled', true);
    await fixture.whenStable();
    await select(file('c.txt'));
    expect(component.files()).toEqual([]);
    expect(fixture.nativeElement.querySelector('button').disabled).toBe(true);
  });

  it('accepts dropped files through the same validation path', async () => {
    const { fixture, component } = await setup({ accept: '.txt', multiple: true });
    const event = new Event('drop', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'dataTransfer', {
      value: { files: [file('yes.txt'), file('no.pdf')] },
    });
    fixture.nativeElement.querySelector('.dropzone').dispatchEvent(event);
    await fixture.whenStable();
    expect(event.defaultPrevented).toBe(true);
    expect(component.files().map((item) => item.name)).toEqual(['yes.txt']);
  });

  it('reports a missing endpoint and keeps the queue available', async () => {
    const { component, select } = await setup();
    await select(file('a.txt'));
    const error = vi.fn();
    component.onError.subscribe(error);
    component.upload();
    expect(error).toHaveBeenCalledOnce();
    expect(component.uploading()).toBe(false);
    expect(component.files()).toHaveLength(1);
  });

  it('supports auto custom upload, progress, completion and prevents duplicate uploads', async () => {
    const { component, select } = await setup({ customUpload: true, auto: true });
    let request!: AvFileUploadRequest;
    const handler = vi.fn((value: AvFileUploadRequest) => (request = value));
    component.uploadHandler.subscribe(handler);
    const uploaded = vi.fn();
    component.onUpload.subscribe(uploaded);
    await select(file('a.txt'));
    expect(handler).toHaveBeenCalledOnce();
    expect(component.uploading()).toBe(true);
    component.upload();
    expect(handler).toHaveBeenCalledOnce();
    request.progress(48);
    expect(component.progress()).toBe(48);
    request.complete({ ok: true });
    request.complete();
    expect(uploaded).toHaveBeenCalledOnce();
    expect(component.files()).toHaveLength(0);
    expect(component.uploadedFiles()).toHaveLength(1);
    expect(component.progress()).toBe(100);
  });

  it('ignores stale callbacks after cancellation and aborts on destruction', async () => {
    const { fixture, component, select } = await setup({ customUpload: true });
    let request!: AvFileUploadRequest;
    component.uploadHandler.subscribe((value) => (request = value));
    await select(file('a.txt'));
    component.upload();
    const stale = request;
    component.clear();
    expect(stale.signal.aborted).toBe(true);
    stale.complete();
    stale.progress(100);
    stale.error('late error');
    expect(component.uploadedFiles()).toEqual([]);
    expect(component.progress()).toBe(0);
    await select(file('b.txt'));
    component.upload();
    fixture.destroy();
    expect(request.signal.aborted).toBe(true);
  });

  it('keeps failed files for retry', async () => {
    const { component, select } = await setup({ customUpload: true });
    let request!: AvFileUploadRequest;
    component.uploadHandler.subscribe((value) => (request = value));
    await select(file('a.txt'));
    component.upload();
    request.error('Try again');
    expect(component.files()).toHaveLength(1);
    expect(component.uploading()).toBe(false);
    component.upload();
    request.complete();
    expect(component.uploadedFiles()).toHaveLength(1);
  });

  it('releases image preview URLs on removal, completion and destruction', async () => {
    const create = vi.fn(() => 'blob:preview');
    const revoke = vi.fn();
    vi.spyOn(URL, 'createObjectURL').mockImplementation(create);
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(revoke);
    const { fixture, component, select } = await setup({ customUpload: true });
    let request!: AvFileUploadRequest;
    component.uploadHandler.subscribe((value) => (request = value));
    const image = file('a.png', 4, 'image/png');
    await select(image);
    component.remove(image);
    await select(image);
    component.upload();
    request.complete();
    await select(image);
    fixture.destroy();
    expect(create).toHaveBeenCalledTimes(3);
    expect(revoke).toHaveBeenCalledTimes(3);
  });

  it('sends multipart POST with configured headers and handles HTTP failure and retry', async () => {
    class Request {
      static current: Request;
      upload = { onprogress: null as any };
      status = 200;
      response = 'ok';
      withCredentials = false;
      timeout = 0;
      onload?: () => void;
      onerror?: () => void;
      onabort?: () => void;
      ontimeout?: () => void;
      open = vi.fn();
      setRequestHeader = vi.fn();
      send = vi.fn();
      abort = vi.fn();
      constructor() {
        Request.current = this;
      }
    }
    vi.stubGlobal('XMLHttpRequest', Request);
    const { component, select } = await setup({
      url: '/api/upload',
      name: 'attachment',
      headers: { 'X-Test': 'yes' },
      withCredentials: true,
    });
    const item = file('a.txt');
    await select(item);
    component.upload();
    const xhr = Request.current;
    expect(xhr.open).toHaveBeenCalledWith('POST', '/api/upload');
    expect(xhr.setRequestHeader).toHaveBeenCalledWith('X-Test', 'yes');
    expect(xhr.withCredentials).toBe(true);
    expect((xhr.send.mock.calls[0] as unknown as [FormData])[0].get('attachment')).toBeInstanceOf(
      File,
    );
    xhr.upload.onprogress({ lengthComputable: true, loaded: 2, total: 4 });
    expect(component.progress()).toBe(50);
    xhr.status = 500;
    xhr.onload!();
    expect(component.files()).toEqual([item]);
    expect(component.uploading()).toBe(false);
    component.upload();
    Request.current.onload!();
    expect(component.uploadedFiles()).toEqual([item]);
  });
});
