import { RenderMode, ServerRoute } from '@angular/ssr';
import { pages } from './seo.data';

export const serverRoutes: ServerRoute[] = [
  ...Object.keys(pages).map((path): ServerRoute => ({ path, renderMode: RenderMode.Server })),
  { path: '', renderMode: RenderMode.Server, status: 301 },
  { path: 'float-label', renderMode: RenderMode.Server, status: 301 },
  {
    path: '**',
    renderMode: RenderMode.Server,
    status: 404,
  },
];
