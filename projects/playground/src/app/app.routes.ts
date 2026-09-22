import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { ComponentDemo } from './component-demo';
import { ButtonDemo } from './button-demo';
import { PasswordDemo } from './password-demo';
import { CheckboxDemo } from './checkbox-demo';
import { DropdownDemo } from './dropdown-demo';
import { SwitchDemo } from './switch-demo';
import { CalendarDemo } from './calendar-demo';
import { TextareaDemo } from './textarea-demo';
import { InputNumberDemo } from './input-number-demo';
import { RadioDemo } from './radio-demo';

export const routes: Routes = [
  {
    path: 'stepper',
    loadComponent: () => import('./stepper-demo').then((module) => module.StepperDemo),
  },
  {
    path: 'divider',
    loadComponent: () => import('./divider-demo').then((module) => module.DividerDemo),
  },
  { path: 'card', loadComponent: () => import('./card-demo').then((module) => module.CardDemo) },
  {
    path: 'accordion',
    loadComponent: () => import('./accordion-demo').then((module) => module.AccordionDemo),
  },
  {
    path: 'organization-chart',
    loadComponent: () =>
      import('./organization-chart-demo').then((module) => module.OrganizationChartDemo),
  },
  {
    path: 'virtual-scroller',
    loadComponent: () =>
      import('./virtual-scroller-demo').then((module) => module.VirtualScrollerDemo),
  },
  {
    path: 'paginator',
    loadComponent: () => import('./paginator-demo').then((module) => module.PaginatorDemo),
  },
  { path: 'tree', loadComponent: () => import('./tree-demo').then((module) => module.TreeDemo) },
  {
    path: 'timeline',
    loadComponent: () => import('./timeline-demo').then((module) => module.TimelineDemo),
  },
  { path: 'table', loadComponent: () => import('./table-demo').then((module) => module.TableDemo) },
  {
    path: 'order-list',
    loadComponent: () => import('./order-list-demo').then((module) => module.OrderListDemo),
  },
  {
    path: 'installation',
    loadComponent: () => import('./installation').then((module) => module.Installation),
  },
  { path: 'radio', component: RadioDemo },
  {
    path: 'slider',
    loadComponent: () => import('./slider-demo').then((module) => module.SliderDemo),
  },
  {
    path: 'data-view',
    loadComponent: () => import('./data-view-demo').then((module) => module.DataViewDemo),
  },
  { path: '', redirectTo: 'input', pathMatch: 'full' },
  { path: 'input', component: ComponentDemo },
  { path: 'button', component: ButtonDemo },
  { path: 'password', component: PasswordDemo },
  { path: 'checkbox', component: CheckboxDemo },
  { path: 'dropdown', component: DropdownDemo },
  { path: 'switch', component: SwitchDemo },
  { path: 'calendar', component: CalendarDemo },
  { path: 'textarea', component: TextareaDemo },
  { path: 'input-number', component: InputNumberDemo },
  {
    path: 'float-label',
    redirectTo: () => inject(Router).createUrlTree(['/input'], { fragment: 'float-label' }),
    pathMatch: 'full',
  },
  { path: '**', redirectTo: 'input' },
];
