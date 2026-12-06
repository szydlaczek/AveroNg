import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideServerRendering, renderApplication } from '@angular/platform-server';
import { AvAutoComplete } from 'avero-ui/auto-complete';
import { AvConfirmDialog } from 'avero-ui/confirm-dialog';
import { AvConfirmPopup } from 'avero-ui/confirm-popup';
import { AvDialog } from 'avero-ui/dialog';
import { AvDrawer } from 'avero-ui/drawer';
import { AvPopover } from 'avero-ui/popover';
import { AvIdGenerator } from './id-generator';

@Component({
  selector: 'app-id-test',
  imports: [AvAutoComplete, AvConfirmDialog, AvConfirmPopup, AvDialog, AvDrawer, AvPopover],
  template: `
    <av-auto-complete ariaLabel="First search" />
    <av-auto-complete ariaLabel="Second search" />
    <av-dialog header="First dialog" />
    <av-dialog header="Second dialog" />
    <av-drawer header="Navigation" />
    <av-confirm-dialog />
    <av-confirm-popup />
    <av-popover />
  `,
})
class IdTestApp {}

function render(): Promise<string> {
  return renderApplication(
    (context) =>
      bootstrapApplication(IdTestApp, { providers: [provideServerRendering()] }, context),
    {
      document: '<html><body><app-id-test></app-id-test></body></html>',
      url: 'http://localhost/',
      allowedHosts: ['localhost'],
    },
  );
}

function idsAndAria(html: string): string[] {
  const document = new DOMParser().parseFromString(html, 'text/html');
  const ids = [...document.querySelectorAll<HTMLElement>('[id]')].map((element) => element.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids).toContain('av-auto-complete-0');
  expect(ids).toContain('av-auto-complete-1');
  expect(ids).toContain('av-dialog-0');
  expect(ids).toContain('av-dialog-1');
  for (const element of document.querySelectorAll('[aria-labelledby]')) {
    for (const id of element.getAttribute('aria-labelledby')?.split(/\s+/).filter(Boolean) ?? [])
      expect(document.getElementById(id), `aria-labelledby refers to ${id}`).not.toBeNull();
  }
  return ids;
}

describe('AvIdGenerator', () => {
  it('keeps independent sequences for prefixes in the same application', () => {
    const generator = TestBed.inject(AvIdGenerator);
    expect(generator.next('custom-control')).toBe('custom-control-0');
    expect(generator.next('custom-control')).toBe('custom-control-1');
    expect(generator.next('custom-label')).toBe('custom-label-0');
    expect(TestBed.inject(AvIdGenerator)).toBe(generator);
  });

  it('restarts default IDs and preserves ARIA relationships on successive SSR requests', async () => {
    const first = idsAndAria(await render());
    expect(idsAndAria(await render())).toEqual(first);
  });

  it('isolates default IDs between concurrent SSR applications', async () => {
    const [first, second] = await Promise.all([render(), render()]);
    expect(idsAndAria(second)).toEqual(idsAndAria(first));
  });
});
