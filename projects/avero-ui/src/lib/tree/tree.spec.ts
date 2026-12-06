import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AvTree, AvTreeNode, AvTreeNodeEvent, AvTreeNodeTemplate } from './tree';
@Component({
  imports: [AvTree, AvTreeNodeTemplate],
  template: `<av-tree
    inputId="test-tree"
    label="Files"
    [value]="nodes()"
    selectionMode="single"
    [(selection)]="selection"
    [(expandedKeys)]="expanded"
    [loading]="loading()"
    [disabled]="disabled()"
    (onNodeSelect)="selections.push($event)"
    (onNodeUnselect)="unselections.push($event)"
    (onNodeExpand)="opens.push($event)"
    (onNodeCollapse)="closes.push($event)"
    ><ng-template [avTreeNode]="nodes()" let-node let-level="level"
      >{{ node.label }}:{{ level }}</ng-template
    ></av-tree
  >`,
})
class Host {
  readonly nodes = signal<AvTreeNode[]>([
    {
      key: 'docs',
      label: 'Documents',
      children: [
        { key: 'a', label: 'Alpha' },
        { key: 'b', label: 'Beta', selectable: false },
      ],
    },
    { key: 'lazy', label: 'Remote', leaf: false },
    { key: 'locked', label: 'Locked', disabled: true },
  ]);
  readonly selection = signal<string | null>(null);
  readonly expanded = signal<readonly string[]>([]);
  readonly loading = signal(false);
  readonly disabled = signal(false);
  readonly selections: AvTreeNodeEvent<unknown>[] = [];
  readonly unselections: AvTreeNodeEvent<unknown>[] = [];
  readonly opens: AvTreeNodeEvent<unknown>[] = [];
  readonly closes: AvTreeNodeEvent<unknown>[] = [];
}
describe('AvTree', () => {
  async function setup() {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    const tree = root.querySelector<HTMLElement>('[role="tree"]')!;
    const key = async (key: string) => {
      tree.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      await fixture.whenStable();
    };
    const active = () =>
      root
        .querySelector('#' + tree.getAttribute('aria-activedescendant'))
        ?.getAttribute('aria-label');
    return { fixture, root, tree, key, active, host: fixture.componentInstance };
  }
  it('expands and collapses without mutating nodes and exposes hierarchy metadata', async () => {
    const { fixture, host, root, key } = await setup();
    const original = JSON.stringify(host.nodes());
    await key('ArrowRight');
    expect(root.querySelectorAll('[role="treeitem"]')).toHaveLength(5);
    const child = root.querySelector('[aria-label="Alpha"]')!;
    expect(child.getAttribute('aria-level')).toBe('2');
    expect(child.getAttribute('aria-setsize')).toBe('2');
    expect(child.textContent).toContain('Alpha:2');
    expect(host.opens).toHaveLength(1);
    await key('ArrowLeft');
    expect(root.querySelectorAll('[role="treeitem"]')).toHaveLength(3);
    expect(host.closes).toHaveLength(1);
    expect(JSON.stringify(host.nodes())).toBe(original);
    host.expanded.set(['docs']);
    await fixture.whenStable();
    expect(host.opens).toHaveLength(1);
  });
  it('navigates visible nodes, parents, boundaries and typeahead and selects with the keyboard', async () => {
    const { host, key, active } = await setup();
    await key('ArrowRight');
    await key('ArrowRight');
    expect(active()).toBe('Alpha');
    await key('Enter');
    expect(host.selection()).toBe('a');
    expect(host.selections[0].node.label).toBe('Alpha');
    await key(' ');
    expect(host.selection()).toBeNull();
    expect(host.unselections).toHaveLength(1);
    await key('ArrowLeft');
    expect(active()).toBe('Documents');
    await key('b');
    expect(active()).toBe('Beta');
    await key('Enter');
    expect(host.selection()).toBeNull();
    await key('End');
    expect(active()).toBe('Locked');
    await key('Enter');
    expect(host.selection()).toBeNull();
    await key('Home');
    expect(active()).toBe('Documents');
  });
  it('preserves lazy expansion after data arrives and blocks interaction during loading', async () => {
    const { fixture, host, root, key, active } = await setup();
    await key('ArrowDown');
    await key('ArrowRight');
    expect(host.expanded()).toContain('lazy');
    host.loading.set(true);
    await fixture.whenStable();
    await key('ArrowDown');
    expect(active()).toBe('Remote');
    expect(root.querySelector('[aria-busy="true"]')).not.toBeNull();
    host.nodes.set([
      host.nodes()[0],
      { key: 'lazy', label: 'Remote', children: [{ key: 'loaded', label: 'Loaded' }] },
    ]);
    host.loading.set(false);
    await fixture.whenStable();
    expect(root.querySelector('[aria-label="Loaded"]')).not.toBeNull();
    expect(host.opens).toHaveLength(1);
    host.disabled.set(true);
    await fixture.whenStable();
    await key('Enter');
    expect(host.selection()).toBeNull();
  });
  it('keeps a valid active descendant when nodes disappear and shows empty state', async () => {
    const { fixture, host, tree, root, key, active } = await setup();
    await key('End');
    host.nodes.set([{ key: 'new', label: 'New' }]);
    await fixture.whenStable();
    expect(active()).toBe('New');
    host.nodes.set([]);
    await fixture.whenStable();
    expect(tree.getAttribute('aria-activedescendant')).toBeNull();
    expect(root.querySelector('[role="status"]')?.textContent).toContain('No nodes found.');
  });
  it('scrolls keyboard navigation into view without moving the page for external updates', async () => {
    const { fixture, host, root, tree, key } = await setup();
    const scroll = vi.fn();
    for (const node of root.querySelectorAll<HTMLElement>('[role="treeitem"]'))
      node.scrollIntoView = scroll;
    host.expanded.set(['docs']);
    await fixture.whenStable();
    expect(scroll).not.toHaveBeenCalled();

    const alpha = root.querySelector<HTMLElement>('[aria-label="Alpha"]')!;
    alpha.scrollIntoView = scroll;
    tree.focus();
    await key('ArrowDown');
    expect(scroll).toHaveBeenCalledOnce();
    expect(scroll).toHaveBeenCalledWith({ block: 'nearest' });

    tree.blur();
    host.expanded.set([]);
    await fixture.whenStable();
    expect(scroll).toHaveBeenCalledOnce();
    expect(root.querySelector('[aria-label="Alpha"]')).toBeNull();
  });
});
