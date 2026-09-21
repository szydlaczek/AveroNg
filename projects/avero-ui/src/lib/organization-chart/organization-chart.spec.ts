import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  AvOrganizationChart,
  AvOrganizationChartNode,
  AvOrganizationChartNodeEvent,
  AvOrganizationChartNodeTemplate,
  AvOrganizationChartSelection,
  AvOrganizationChartSelectionMode,
} from './organization-chart';

interface Info {
  title: string;
}
@Component({
  imports: [AvOrganizationChart, AvOrganizationChartNodeTemplate],
  template: `<av-organization-chart
    inputId="organization"
    label="Our team"
    [value]="nodes()"
    [selectionMode]="mode()"
    [(selection)]="selection"
    [(expandedKeys)]="expanded"
    [collapsible]="collapsible()"
    [disabled]="disabled()"
    [loading]="loading()"
    (onNodeSelect)="selects.push($event)"
    (onNodeUnselect)="unselects.push($event)"
    (onNodeExpand)="opens.push($event)"
    (onNodeCollapse)="closes.push($event)"
  >
    <ng-template
      [avOrganizationChartNode]="nodes()"
      type="person"
      let-node
      let-level="level"
      let-selected="selected"
    >
      <strong class="person">{{ node.data?.title }}:{{ level }}:{{ selected }}</strong>
      <button (click)="actions = actions + 1">Details</button>
    </ng-template>
    <ng-template [avOrganizationChartNode]="nodes()" let-node
      ><span class="fallback">{{ node.label }}</span></ng-template
    >
  </av-organization-chart>`,
})
class Host {
  readonly nodes = signal<AvOrganizationChartNode<Info>[]>([
    {
      key: 'ceo',
      label: 'Alex',
      type: 'person',
      data: { title: 'CEO' },
      styleClass: 'executive',
      style: { '--av-organization-chart-node-background': 'pink' },
      children: [
        { key: 'team', label: 'Engineering', children: [{ key: 'dev', label: 'Development' }] },
        {
          key: 'locked',
          label: 'Locked',
          disabled: true,
          children: [{ key: 'child', label: 'Child' }],
        },
        { key: 'plain', label: 'Unselectable', selectable: false, type: 'unknown' },
      ],
    },
  ]);
  readonly mode = signal<AvOrganizationChartSelectionMode>('single');
  readonly selection = signal<AvOrganizationChartSelection>(null);
  readonly expanded = signal<readonly string[] | null>(null);
  readonly collapsible = signal(true);
  readonly disabled = signal(false);
  readonly loading = signal(false);
  readonly selects: AvOrganizationChartNodeEvent<Info>[] = [];
  readonly unselects: AvOrganizationChartNodeEvent<Info>[] = [];
  readonly opens: AvOrganizationChartNodeEvent<Info>[] = [];
  readonly closes: AvOrganizationChartNodeEvent<Info>[] = [];
  actions = 0;
}

describe('AvOrganizationChart', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const tree = root.querySelector<HTMLElement>('[role="tree"]')!;
    const node = (label: string) =>
      root.querySelector<HTMLElement>(`[role="treeitem"][aria-label="${label}"]`)!;
    const click = async (label: string) => {
      node(label).querySelector<HTMLElement>('.node-card')!.click();
      await fixture.whenStable();
    };
    const key = async (key: string) => {
      tree.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      await fixture.whenStable();
    };
    const active = () =>
      root
        .querySelector(`[id="${tree.getAttribute('aria-activedescendant')}"]`)
        ?.getAttribute('aria-label');
    return { fixture, host: fixture.componentInstance, root, tree, node, click, key, active };
  }

  it('renders nested groups, typed templates, fallback content and node styling', async () => {
    const { root, node } = await setup();
    expect(root.querySelectorAll('[role="treeitem"]')).toHaveLength(6);
    expect(node('Alex').querySelector('.person')!.textContent).toBe('CEO:1:false');
    expect(node('Unselectable').querySelector('.fallback')!.textContent).toBe('Unselectable');
    expect(node('Engineering').getAttribute('aria-level')).toBe('2');
    expect(node('Engineering').getAttribute('aria-posinset')).toBe('1');
    expect(node('Engineering').getAttribute('aria-setsize')).toBe('3');
    expect(node('Development').getAttribute('aria-level')).toBe('3');
    expect(node('Development').hasAttribute('aria-expanded')).toBe(false);
    const card = node('Alex').querySelector<HTMLElement>('.executive')!;
    expect(card.style.getPropertyValue('--av-organization-chart-node-background')).toBe('pink');
    expect(node('Alex').querySelector(':scope > [role="group"]')).not.toBeNull();
  });

  it('collapses without selecting or mutating data and restores descendant expansion', async () => {
    const { fixture, host, root, node } = await setup();
    const original = JSON.stringify(host.nodes());
    root.querySelector<HTMLButtonElement>('[aria-label="Collapse Alex"]')!.click();
    await fixture.whenStable();
    expect(root.querySelectorAll('[role="treeitem"]')).toHaveLength(1);
    expect(host.selection()).toBeNull();
    expect(host.selects).toHaveLength(0);
    expect(host.closes).toHaveLength(1);
    expect(host.expanded()).toContain('team');
    root.querySelector<HTMLButtonElement>('[aria-label="Expand Alex"]')!.click();
    await fixture.whenStable();
    expect(node('Development')).not.toBeNull();
    expect(host.opens).toHaveLength(1);
    expect(JSON.stringify(host.nodes())).toBe(original);
    host.expanded.set([]);
    await fixture.whenStable();
    expect(root.querySelectorAll('[role="treeitem"]')).toHaveLength(1);
    expect(host.closes).toHaveLength(1);
  });

  it('toggles single and multiple selection independently and respects selection restrictions', async () => {
    const { fixture, host, click, node, tree } = await setup();
    await click('Alex');
    expect(host.selection()).toBe('ceo');
    expect(host.selects[0].node.key).toBe('ceo');
    expect(node('Alex').getAttribute('aria-selected')).toBe('true');
    await click('Engineering');
    expect(host.selection()).toBe('team');
    expect(node('Alex').getAttribute('aria-selected')).toBe('false');
    await click('Engineering');
    expect(host.selection()).toBeNull();
    expect(host.unselects).toHaveLength(1);
    host.mode.set('multiple');
    host.selection.set([]);
    await fixture.whenStable();
    await click('Alex');
    await click('Development');
    expect(host.selection()).toEqual(['ceo', 'dev']);
    expect(tree.getAttribute('aria-multiselectable')).toBe('true');
    await click('Alex');
    expect(host.selection()).toEqual(['dev']);
    await click('Locked');
    await click('Unselectable');
    expect(host.selection()).toEqual(['dev']);
    expect(node('Unselectable').hasAttribute('aria-selected')).toBe(false);
    host.mode.set('none');
    await fixture.whenStable();
    await click('Engineering');
    expect(host.selection()).toEqual(['dev']);
    expect(node('Development').hasAttribute('aria-selected')).toBe(false);
  });

  it('navigates the visible hierarchy, selects by keyboard and keeps a valid active node', async () => {
    const { fixture, host, key, active, tree, root } = await setup();
    await key('ArrowRight');
    expect(active()).toBe('Engineering');
    await key('ArrowRight');
    expect(active()).toBe('Development');
    await key('Enter');
    expect(host.selection()).toBe('dev');
    await key(' ');
    expect(host.selection()).toBeNull();
    await key('ArrowLeft');
    expect(active()).toBe('Engineering');
    await key('ArrowLeft');
    expect(active()).toBe('Engineering');
    expect(host.closes).toHaveLength(1);
    await key('ArrowRight');
    expect(host.opens).toHaveLength(1);
    await key('ArrowDown');
    expect(active()).toBe('Development');
    await key('ArrowUp');
    expect(active()).toBe('Engineering');
    await key('End');
    expect(active()).toBe('Unselectable');
    await key('Home');
    expect(active()).toBe('Alex');
    host.nodes.set([{ key: 'replacement', label: 'Replacement' }]);
    await fixture.whenStable();
    expect(active()).toBe('Replacement');
    host.nodes.set([]);
    await fixture.whenStable();
    expect(tree.getAttribute('aria-activedescendant')).toBeNull();
    expect(root.querySelector('[role="status"]')!.textContent).toContain('No nodes found');
  });

  it('blocks disabled/loading interactions while custom controls remain independent', async () => {
    const { fixture, host, root, node, click, key, tree } = await setup();
    node('Alex').querySelector<HTMLButtonElement>('.node-content button')!.click();
    await fixture.whenStable();
    expect(host.actions).toBe(1);
    expect(host.selection()).toBeNull();
    expect(root.querySelector<HTMLButtonElement>('[aria-label="Collapse Locked"]')!.disabled).toBe(
      true,
    );
    host.loading.set(true);
    await fixture.whenStable();
    await click('Alex');
    await key('ArrowLeft');
    expect(host.closes).toHaveLength(0);
    expect(host.selects).toHaveLength(0);
    expect(root.querySelector('[aria-busy="true"]')).not.toBeNull();
    host.loading.set(false);
    host.disabled.set(true);
    await fixture.whenStable();
    await click('Alex');
    await key('Enter');
    expect(host.selection()).toBeNull();
    expect(tree.getAttribute('tabindex')).toBe('-1');
  });

  it('honors initial expansion, supports lazy children and forces static branches open', async () => {
    const { fixture, host, root, key } = await setup();
    host.nodes.set([{ key: 'remote', label: 'Remote', leaf: false, expanded: false }]);
    await fixture.whenStable();
    expect(root.querySelector('[aria-label="Expand Remote"]')).not.toBeNull();
    await key('ArrowRight');
    expect(host.expanded()).toEqual(['remote']);
    host.nodes.set([
      { key: 'remote', label: 'Remote', children: [{ key: 'loaded', label: 'Loaded' }] },
    ]);
    await fixture.whenStable();
    expect(root.querySelectorAll('[role="treeitem"]')).toHaveLength(2);
    expect(host.opens).toHaveLength(1);
    host.expanded.set([]);
    host.collapsible.set(false);
    await fixture.whenStable();
    expect(root.querySelectorAll('[role="treeitem"]')).toHaveLength(2);
    expect(root.querySelector('.toggler')).toBeNull();
    await key('ArrowLeft');
    expect(root.querySelectorAll('[role="treeitem"]')).toHaveLength(2);
  });

  it('renders plain labels and multiple roots without requiring templates', async () => {
    const fixture = TestBed.createComponent(AvOrganizationChart);
    fixture.componentRef.setInput('inputId', 'plain');
    fixture.componentRef.setInput('value', [
      { key: 'one', label: 'One' },
      { key: 'two', label: 'Two' },
    ]);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelectorAll('.roots > li')).toHaveLength(2);
    expect(root.querySelector('.node-content')!.textContent?.trim()).toBe('One');
    expect(root.querySelector('.children')).toBeNull();
  });
});
