import { TestBed } from '@angular/core/testing';
import { provideRouter, TitleStrategy } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { SeoTitleStrategy } from './seo';

describe('Documentation SEO navigation', () => {
  it('updates metadata and canonical URLs after navigation and marks missing pages noindex', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), { provide: TitleStrategy, useClass: SeoTitleStrategy }],
    });
    const harness = await RouterTestingHarness.create('/accordion');
    expect(document.title).toBe('Accordion | Avero UI Angular Components');
    await harness.navigateByUrl('/button?source=test#overview');
    expect(document.title).toBe('Button | Avero UI Angular Components');
    expect(document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.href).toBe(
      'https://avero-ui.org/button',
    );
    expect(document.querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(document.querySelector<HTMLMetaElement>('meta[name="description"]')?.content).toContain(
      'Buttons',
    );
    await harness.navigateByUrl('/not-a-component');
    expect(document.querySelector<HTMLMetaElement>('meta[name="robots"]')?.content).toBe(
      'noindex, follow',
    );
    await harness.navigateByUrl('/input');
    expect(document.querySelector<HTMLMetaElement>('meta[name="robots"]')?.content).toBe(
      'index, follow',
    );
  });
});
