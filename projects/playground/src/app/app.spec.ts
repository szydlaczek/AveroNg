import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';

describe('Playground', () => {
  it('opens Stepper and validates the linear flow before continuing', async () => {
    const { fixture, root, router } = await setup();
    root
      .querySelector<HTMLAnchorElement>('nav[aria-label="Panel components"] a[href="/stepper"]')!
      .click();
    await fixture.whenStable();
    expect(router.url).toBe('/stepper');
    expect(root.querySelector('h1')?.textContent).toBe('Stepper');
    root.querySelector<HTMLButtonElement>('#overview .next')!.click();
    await fixture.whenStable();
    expect(root.querySelector('#overview [role="status"]')?.textContent).toContain('2 of 3');
    const next = root.querySelector<HTMLButtonElement>('#linear .next')!;
    expect(next.disabled).toBe(true);
    const name = root.querySelector<HTMLInputElement>('#stepper-name')!;
    name.value = 'Alex';
    name.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(next.disabled).toBe(false);
    next.click();
    await fixture.whenStable();
    const review = root.querySelector<HTMLElement>('#account-flow-n-2-panel')!;
    expect(review.hidden).toBe(false);
    expect(review.textContent).toContain('Alex');
    review.querySelector<HTMLButtonElement>('.next')!.click();
    await fixture.whenStable();
    expect(review.querySelector('[role="status"]')?.textContent).toContain('setup is complete');
  });
  it('opens Card from the Panel group and runs the footer action', async () => {
    const { fixture, root, router } = await setup();
    root
      .querySelector<HTMLAnchorElement>('nav[aria-label="Panel components"] a[href="/card"]')!
      .click();
    await fixture.whenStable();
    expect(router.url).toBe('/card');
    expect(root.querySelector('h1')?.textContent).toBe('Card');
    const save = root.querySelector<HTMLButtonElement>('#advanced av-card button')!;
    save.click();
    await fixture.whenStable();
    expect(save.getAttribute('aria-pressed')).toBe('true');
    expect(root.querySelector('.event-status')?.textContent).toContain('Project saved');
    save.click();
    await fixture.whenStable();
    expect(save.getAttribute('aria-pressed')).toBe('false');
  });
  it('opens Accordion from the Panel group and controls single, multiple and lazy panels', async () => {
    const { fixture, root, router } = await setup();
    root
      .querySelector<HTMLAnchorElement>('nav[aria-label="Panel components"] a[href="/accordion"]')!
      .click();
    await fixture.whenStable();
    expect(router.url).toBe('/accordion');
    expect(root.querySelector('h1')?.textContent).toBe('Accordion');
    root.querySelector<HTMLButtonElement>('#overview .controls button')!.click();
    await fixture.whenStable();
    expect(root.querySelector('#guide-s-customization-header')?.getAttribute('aria-expanded')).toBe(
      'true',
    );
    expect(
      root.querySelector('#guide-s-getting-started-header')?.getAttribute('aria-expanded'),
    ).toBe('false');
    expect(root.querySelectorAll('#multiple [aria-expanded="true"]')).toHaveLength(2);
    expect(root.querySelector('#project-note')).toBeNull();
    root.querySelector<HTMLButtonElement>('#lazy-editor-s-notes-header')!.click();
    await fixture.whenStable();
    expect(root.querySelector('#project-note')).not.toBeNull();
  });
  it('opens OrganizationChart, selects nodes and collapses a branch', async () => {
    const { fixture, root, router } = await setup();
    root.querySelector<HTMLAnchorElement>('a[href="/organization-chart"]')!.click();
    await fixture.whenStable();
    expect(router.url).toBe('/organization-chart');
    expect(root.querySelector('h1')?.textContent).toBe('OrganizationChart');
    root.querySelector<HTMLElement>('#team-chart [aria-label="Jamie Chen"] .node-card')!.click();
    await fixture.whenStable();
    expect(root.querySelector('.event-status')?.textContent).toContain('Selected: Jamie Chen');
    const mode = root.querySelector<HTMLSelectElement>('#chart-selection')!;
    mode.value = 'multiple';
    mode.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    root.querySelector<HTMLElement>('#team-chart [aria-label="Design"] .node-card')!.click();
    root.querySelector<HTMLElement>('#team-chart [aria-label="Platform"] .node-card')!.click();
    await fixture.whenStable();
    expect(root.querySelectorAll('#team-chart [aria-selected="true"]')).toHaveLength(2);
    root.querySelector<HTMLButtonElement>('[aria-label="Collapse Jamie Chen"]')!.click();
    await fixture.whenStable();
    expect(root.querySelector('#team-chart [aria-label="Design"]')).toBeNull();
    expect(root.querySelector('#team-chart [aria-label="Platform"]')).not.toBeNull();
  });
  it('opens VirtualScroller and jumps through a bounded collection', async () => {
    const dimensions = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(320);
    try {
      const { fixture, root, router } = await setup();
      root.querySelector<HTMLAnchorElement>('a[href="/virtual-scroller"]')!.click();
      await fixture.whenStable();
      expect(router.url).toBe('/virtual-scroller');
      expect(root.querySelector('h1')?.textContent).toBe('VirtualScroller');
      root.querySelectorAll<HTMLButtonElement>('#overview button')[1].click();
      await fixture.whenStable();
      expect(root.querySelector('#overview av-virtual-scroller')!.textContent).toContain(
        'Project 05000',
      );
      expect(root.querySelectorAll('#overview .item').length).toBeLessThan(20);
    } finally {
      dimensions.mockRestore();
    }
  });
  it('opens Paginator and updates its record collection', async () => {
    const { fixture, root, router } = await setup();
    root.querySelector<HTMLAnchorElement>('a[href="/paginator"]')!.click();
    await fixture.whenStable();
    expect(router.url).toBe('/paginator');
    expect(root.querySelectorAll('.records li')).toHaveLength(5);
    root.querySelector<HTMLButtonElement>('#overview [aria-label="Next page"]')!.click();
    await fixture.whenStable();
    expect(root.querySelector('.records li')?.textContent).toContain('Project 06');
    const select = root.querySelector<HTMLSelectElement>('#overview select')!;
    select.value = '10';
    select.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    expect(root.querySelectorAll('.records li')).toHaveLength(10);
    expect(root.querySelector('.records li')?.textContent).toContain('Project 01');
  });
  it('opens Tree and selects a nested file', async () => {
    const { fixture, root, router } = await setup();
    root.querySelector<HTMLAnchorElement>('a[href="/tree"]')!.click();
    await fixture.whenStable();
    expect(router.url).toBe('/tree');
    root.querySelector<HTMLButtonElement>('button[aria-label="Expand Work"]')!.click();
    await fixture.whenStable();
    root.querySelector<HTMLElement>('[role="treeitem"][aria-label="Project brief.pdf"]')!.click();
    await fixture.whenStable();
    expect(root.querySelector('.event-status')?.textContent).toContain(
      'Selected: Project brief.pdf',
    );
    expect(root.querySelector('.selection')?.textContent).toContain('brief');
  });
  it('opens Timeline and runs its event actions', async () => {
    const { fixture, root, router } = await setup();
    root.querySelector<HTMLAnchorElement>('a[href="/timeline"]')!.click();
    await fixture.whenStable();
    expect(router.url).toBe('/timeline');
    expect(root.querySelectorAll('#overview av-timeline li')).toHaveLength(4);
    root.querySelector<HTMLButtonElement>('#overview av-timeline button')!.click();
    await fixture.whenStable();
    expect(root.querySelector('.event-status')?.textContent).toContain(
      'Ordered: Your order has been confirmed.',
    );
  });
  it('loads remote table pages and clears the loading state after each response', async () => {
    const { fixture, root } = await setup('/table');
    const section = root.querySelector('#server-pagination')!;
    expect(section.querySelector('[aria-busy="true"]')).not.toBeNull();
    await new Promise((resolve) => setTimeout(resolve, 850));
    await fixture.whenStable();
    expect(section.querySelectorAll('tbody tr')).toHaveLength(3);
    expect(section.querySelector('tbody')?.textContent).toContain('Studio headphones');
    const next = section.querySelector<HTMLButtonElement>('[aria-label="Next page"]')!;
    next.click();
    await fixture.whenStable();
    expect(next.disabled).toBe(true);
    expect(section.querySelector('tbody')?.textContent).toContain('Loading records');
    await new Promise((resolve) => setTimeout(resolve, 850));
    await fixture.whenStable();
    expect(section.querySelector('[aria-busy="true"]')).toBeNull();
    expect(section.querySelector('tbody')?.textContent).toContain('Ceramic mug');
    expect(section.querySelector('nav')?.textContent).toContain('4–6 of 8');
    expect(next.disabled).toBe(false);
  });
  it('opens DataView from the Data group and filters its collection', async () => {
    const { fixture, root, router } = await setup();
    root
      .querySelector<HTMLAnchorElement>('nav[aria-label="Data components"] a[href="/data-view"]')!
      .click();
    await fixture.whenStable();
    expect(router.url).toBe('/data-view');
    expect(root.querySelector('h1')?.textContent).toBe('DataView');
    const search = root.querySelector<HTMLInputElement>(
      '[placeholder="Search by name or category"]',
    )!;
    search.value = 'headphones';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelectorAll('av-data-view li')).toHaveLength(1);
    expect(root.querySelector('av-data-view h3')?.textContent).toBe('Studio headphones');
  });
  it('synchronizes the slider and numeric editor in both directions', async () => {
    const { fixture, root } = await setup('/slider');
    const slider = root.querySelector<HTMLInputElement>('#amount-slider')!;
    const number = root.querySelector<HTMLInputElement>('#amount')!;
    slider.value = '70';
    slider.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(number.value).toBe('70');
    number.value = '30';
    number.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(slider.value).toBe('30');
    for (const value of ['53', '27', '80']) {
      slider.value = value;
      slider.dispatchEvent(new Event('input', { bubbles: true }));
      await fixture.whenStable();
      expect(number.value).toBe(value);
    }
    root.querySelector<HTMLButtonElement>('#forms button')!.click();
    await fixture.whenStable();
    expect(slider.value).toBe('25');
    expect(number.value).toBe('25');
  });
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter(routes)],
    }).compileComponents();
  });

  async function setup(url = '/') {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl(url);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    return { fixture, router, root };
  }

  it('opens Input by default and includes floating labels on its page', async () => {
    const { root, router } = await setup();
    expect(router.url).toBe('/input');
    expect(root.querySelector('h1')?.textContent).toBe('Input');
    const sidebarPaths = Array.from(root.querySelectorAll<HTMLAnchorElement>('.sidebar nav a')).map(
      (link) => link.getAttribute('href'),
    );
    expect(sidebarPaths.sort()).toEqual(
      routes
        .filter((route) => route.loadComponent)
        .map((route) => '/' + route.path)
        .sort(),
    );
    expect(
      root.querySelector('nav[aria-label="Components"] a[aria-current="page"]')?.textContent,
    ).toContain('Input');
    expect(root.querySelector('#float-label av-float-label input')).not.toBeNull();
  });

  it('redirects the old floating label URL to its section on Input', async () => {
    const { root, router } = await setup('/float-label');
    expect(router.url).toBe('/input#float-label');
    expect(root.querySelector('h1')?.textContent).toBe('Input');
  });

  it('shows calendar selection events in the playground', async () => {
    const { fixture, root } = await setup('/calendar');
    expect(root.querySelector('h1')?.textContent).toBe('Calendar');
    root.querySelector<HTMLButtonElement>('#appointment')!.click();
    await fixture.whenStable();
    root.querySelector<HTMLButtonElement>('#overview .day:not(:disabled)')!.click();
    await fixture.whenStable();
    expect(root.querySelector('[role="status"]')?.textContent).toContain('Selected:');
  });

  it('shows switch events and synchronizes the reactive form example', async () => {
    const { fixture, root } = await setup('/switch');
    expect(root.querySelector('h1')?.textContent).toBe('Switch');
    const toggle = root.querySelector<HTMLInputElement>('#overview input')!;
    toggle.click();
    await fixture.whenStable();
    expect(root.querySelector('[role="status"]')?.textContent).toContain('Notifications enabled.');
    toggle.click();
    await fixture.whenStable();
    expect(root.querySelector('[role="status"]')?.textContent).toContain('Notifications disabled.');
    const formSwitch = root.querySelector<HTMLInputElement>('#forms input')!;
    formSwitch.click();
    await fixture.whenStable();
    expect(formSwitch.checked).toBe(false);
    root.querySelector<HTMLButtonElement>('#forms button')!.click();
    await fixture.whenStable();
    expect(formSwitch.checked).toBe(true);
  });

  it('selects and clears every checkbox through the mixed select-all control', async () => {
    const { root, fixture } = await setup('/checkbox');
    const parent = root.querySelector<HTMLInputElement>('#indeterminate input')!;
    const children = root.querySelectorAll<HTMLInputElement>('#indeterminate .children input');
    expect(parent.indeterminate).toBe(true);
    parent.click();
    await fixture.whenStable();
    expect(parent.indeterminate).toBe(false);
    for (const child of children) expect(child.checked).toBe(true);
    parent.click();
    await fixture.whenStable();
    for (const child of children) expect(child.checked).toBe(false);
    children[1].click();
    await fixture.whenStable();
    expect(parent.indeterminate).toBe(true);
    expect(root.querySelector('[role="status"]')?.textContent).toContain('SMS');
  });

  it('opens Table and filters, sorts and runs custom cell actions', async () => {
    const { root, fixture, router } = await setup();
    root
      .querySelector<HTMLAnchorElement>('nav[aria-label="Data components"] a[href="/table"]')!
      .click();
    await fixture.whenStable();
    expect(router.url).toBe('/table');
    root.querySelector<HTMLButtonElement>('th:nth-child(3) button')!.click();
    await fixture.whenStable();
    expect(root.querySelector('tbody tr')?.textContent).toContain('Pocket notebook');
    const input = root.querySelector<HTMLInputElement>('#overview input')!;
    input.value = 'audio';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(root.querySelectorAll('#overview tbody tr')).toHaveLength(2);
    root.querySelector<HTMLButtonElement>('tbody button')!.click();
    await fixture.whenStable();
    expect(root.querySelector('.event-status')?.textContent).toContain('Wireless speaker');
  });

  it('opens Button from the sidebar and runs its examples', async () => {
    const { root, fixture, router } = await setup();
    root
      .querySelector<HTMLAnchorElement>('nav[aria-label="Components"] a[href="/button"]')!
      .click();
    await fixture.whenStable();
    expect(router.url).toBe('/button');
    expect(root.querySelector('h1')?.textContent).toBe('Button');
    expect(root.querySelector('a[aria-current="page"]')?.textContent).toContain('Button');
    root.querySelector<HTMLButtonElement>('#overview button')!.click();
    await fixture.whenStable();
    expect(root.querySelector('[role="status"]')?.textContent).toContain('Saved 1 time(s).');
    const buttons = root.querySelectorAll<HTMLButtonElement>('#disabled .preview button');
    expect(buttons.length).toBe(4);
    for (const button of buttons) expect(button.disabled).toBe(true);
    root.querySelector<HTMLButtonElement>('.toggle-row button')!.click();
    await fixture.whenStable();
    for (const button of buttons) expect(button.disabled).toBe(false);
  });

  it('links to existing sections including floating labels', async () => {
    const { root, router, fixture } = await setup('/input');
    const links = root.querySelectorAll<HTMLAnchorElement>('nav[aria-label="On this page"] a');
    expect(links.length).toBe(root.querySelectorAll('article section[id]').length);
    for (const link of links) {
      expect(root.querySelector(link.hash)).not.toBeNull();
      expect(link.getAttribute('href')).toContain('/input#');
    }
    root.querySelector<HTMLAnchorElement>('a[href="/input#float-label"]')!.click();
    await fixture.whenStable();
    expect(router.url).toBe('/input#float-label');
  });

  it('toggles both label variants without losing their values', async () => {
    const { fixture, root } = await setup();
    const inputs = root.querySelectorAll<HTMLInputElement>('section#disabled input');
    const button = root.querySelector<HTMLButtonElement>('section#disabled button')!;
    expect(inputs.length).toBe(2);
    for (const input of inputs) expect(input.disabled).toBe(true);
    button.click();
    await fixture.whenStable();
    for (const input of inputs) {
      expect(input.disabled).toBe(false);
      input.value = 'User value';
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }
    expect(button.textContent).toContain('Disable inputs');
    button.click();
    await fixture.whenStable();
    for (const input of inputs) expect(input.disabled).toBe(true);
    expect(button.textContent).toContain('Enable inputs');
    button.click();
    await fixture.whenStable();
    for (const input of inputs) {
      expect(input.disabled).toBe(false);
      expect(input.value).toBe('User value');
    }
  });
});
