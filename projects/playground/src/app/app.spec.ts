import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
    })
      .compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Input');
  });

  it('toggles the native disabled state without losing the entered value', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const input = root.querySelector<HTMLInputElement>('#disabled')!;
    const button = root.querySelector<HTMLButtonElement>('button')!;

    expect(input.disabled).toBe(true);
    expect(button.textContent).toContain('Enable input');
    button.click();
    await fixture.whenStable();
    expect(input.disabled).toBe(false);
    expect(button.textContent).toContain('Disable input');

    input.value = 'User value';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    button.click();
    await fixture.whenStable();
    expect(input.disabled).toBe(true);
    expect(button.textContent).toContain('Enable input');
    expect(input.value).toBe('User value');

    button.click();
    await fixture.whenStable();
    expect(input.disabled).toBe(false);
    expect(input.value).toBe('User value');
  });
});
