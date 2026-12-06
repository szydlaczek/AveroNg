import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { pages } from './seo.data';

describe('Every documentation page', () => {
  it('has unique routes and matching page metadata', () => {
    const routePaths = routes.map((route) => route.path);
    expect(new Set(routePaths).size).toBe(routePaths.length);
    expect(
      routes
        .filter((route) => route.loadComponent)
        .map((route) => route.path)
        .sort(),
    ).toEqual(Object.keys(pages).sort());
  });

  for (const route of routes.filter((route) => route.loadComponent)) {
    it(`renders /${route.path} and its section links`, async () => {
      TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
      const harness = await RouterTestingHarness.create('/' + route.path);
      const root = harness.routeNativeElement!;
      expect(root.querySelector('h1')?.textContent?.trim()).toBe(pages[route.path!].name);
      for (const link of root.querySelectorAll<HTMLAnchorElement>(
        'nav[aria-label="On this page"] a',
      )) {
        expect(root.querySelector(link.hash), `${route.path}: ${link.hash}`).not.toBeNull();
      }
    });
  }
});
