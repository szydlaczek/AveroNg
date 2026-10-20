import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { pages } from './seo.data';
import { NotFound } from './not-found';

const componentRoutes: Routes = [
  { path: 'fluid', loadComponent: () => import('./fluid-demo').then((module) => module.FluidDemo) },
  { path: 'focustrap', loadComponent: () => import('./focus-trap-demo').then((module) => module.FocusTrapDemo) },
  { path: 'classnames', loadComponent: () => import('./class-names-demo').then((module) => module.ClassNamesDemo) },
  { path: 'bind', loadComponent: () => import('./bind-demo').then((module) => module.BindDemo) },
  { path: 'knob', loadComponent: () => import('./knob-demo').then((module) => module.KnobDemo) },
  { path: 'rating', loadComponent: () => import('./rating-demo').then((module) => module.RatingDemo) },
  { path: 'toggle-button', loadComponent: () => import('./toggle-button-demo').then((module) => module.ToggleButtonDemo) },
  { path: 'input-otp', loadComponent: () => import('./input-otp-demo').then((module) => module.InputOtpDemo) },
  { path: 'input-mask', loadComponent: () => import('./input-mask-demo').then((module) => module.InputMaskDemo) },
  { path: 'input-group', loadComponent: () => import('./input-group-demo').then((module) => module.InputGroupDemo) },
  { path: 'icon-field', loadComponent: () => import('./icon-field-demo').then((module) => module.IconFieldDemo) },
  { path: 'color-picker', loadComponent: () => import('./color-picker-demo').then((module) => module.ColorPickerDemo) },
  { path: 'cascade-select', loadComponent: () => import('./cascade-select-demo').then((module) => module.CascadeSelectDemo) },
  { path: 'auto-complete', loadComponent: () => import('./auto-complete-demo').then((module) => module.AutoCompleteDemo) },
  { path: 'progress-spinner', loadComponent: () => import('./progress-spinner-demo').then((module) => module.ProgressSpinnerDemo) },
  { path: 'progress-bar', loadComponent: () => import('./progress-bar-demo').then((module) => module.ProgressBarDemo) },
  { path: 'chip', loadComponent: () => import('./chip-demo').then((module) => module.ChipDemo) },
  { path: 'block-ui', loadComponent: () => import('./block-ui-demo').then((module) => module.BlockUIDemo) },
  { path: 'badge', loadComponent: () => import('./badge-demo').then((module) => module.BadgeDemo) },
  { path: 'badge', loadComponent: () => import('./badge-demo').then((module) => module.BadgeDemo) },
  { path: 'avatar', loadComponent: () => import('./avatar-demo').then((module) => module.AvatarDemo) },
  { path: 'avatar', loadComponent: () => import('./avatar-demo').then((module) => module.AvatarDemo) },
  { path: 'auto-focus', loadComponent: () => import('./auto-focus-demo').then((module) => module.AutoFocusDemo) },
  { path: 'auto-focus', loadComponent: () => import('./auto-focus-demo').then((module) => module.AutoFocusDemo) },
  { path: 'animate-on-scroll', loadComponent: () => import('./animate-on-scroll-demo').then((module) => module.AnimateOnScrollDemo) },
  { path: 'animate-on-scroll', loadComponent: () => import('./animate-on-scroll-demo').then((module) => module.AnimateOnScrollDemo) },
  { path: 'image-compare', loadComponent: () => import('./image-compare-demo').then((module) => module.ImageCompareDemo) },
  { path: 'image-compare', loadComponent: () => import('./image-compare-demo').then((module) => module.ImageCompareDemo) },
  { path: 'image', loadComponent: () => import('./image-demo').then((module) => module.ImageDemo) },
  { path: 'image', loadComponent: () => import('./image-demo').then((module) => module.ImageDemo) },
  { path: 'galleria', loadComponent: () => import('./galleria-demo').then((module) => module.GalleriaDemo) },
  { path: 'galleria', loadComponent: () => import('./galleria-demo').then((module) => module.GalleriaDemo) },
  { path: 'carousel', loadComponent: () => import('./carousel-demo').then((module) => module.CarouselDemo) },
  { path: 'toast', loadComponent: () => import('./toast-demo').then((module) => module.ToastDemo) },
  { path: 'message', loadComponent: () => import('./message-demo').then((module) => module.MessageDemo) },
  { path: 'chart', loadComponent: () => import('./chart-demo').then((module) => module.ChartDemo) },
  { path: 'tiered-menu', loadComponent: () => import('./tiered-menu-demo').then((module) => module.TieredMenuDemo) },
  { path: 'panel-menu', loadComponent: () => import('./panel-menu-demo').then((module) => module.PanelMenuDemo) },
  { path: 'mega-menu', loadComponent: () => import('./mega-menu-demo').then((module) => module.MegaMenuDemo) },
  { path: 'menubar', loadComponent: () => import('./menubar-demo').then((module) => module.MenubarDemo) },
  { path: 'menu', loadComponent: () => import('./menu-demo').then((module) => module.MenuDemo) },
  { path: 'dock', loadComponent: () => import('./dock-demo').then((module) => module.DockDemo) },
  { path: 'context-menu', loadComponent: () => import('./context-menu-demo').then((module) => module.ContextMenuDemo) },
  { path: 'breadcrumb', loadComponent: () => import('./breadcrumb-demo').then((module) => module.BreadcrumbDemo) },
  { path: 'file-upload', loadComponent: () => import('./file-upload-demo').then((module) => module.FileUploadDemo) },
  { path: 'tooltip', loadComponent: () => import('./tooltip-demo').then((module) => module.TooltipDemo) },
  { path: 'popover', loadComponent: () => import('./popover-demo').then((module) => module.PopoverDemo) },
  { path: 'dynamic-dialog', loadComponent: () => import('./dynamic-dialog-demo').then((module) => module.DynamicDialogDemo) },
  { path: 'drawer', loadComponent: () => import('./drawer-demo').then((module) => module.DrawerDemo) },
  { path: 'dialog', loadComponent: () => import('./dialog-demo').then((module) => module.DialogDemo) },
  { path: 'confirm-popup', loadComponent: () => import('./confirm-popup-demo').then((module) => module.ConfirmPopupDemo) },
  { path: 'confirm-dialog', loadComponent: () => import('./confirm-dialog-demo').then((module) => module.ConfirmDialogDemo) },
  { path: 'scroll-panel', loadComponent: () => import('./scroll-panel-demo').then((module) => module.ScrollPanelDemo) },
  { path: 'fieldset', loadComponent: () => import('./fieldset-demo').then((module) => module.FieldsetDemo) },
  { path: 'splitter', loadComponent: () => import('./splitter-demo').then((module) => module.SplitterDemo) },
  { path: 'toolbar', loadComponent: () => import('./toolbar-demo').then((module) => module.ToolbarDemo) },
  { path: 'tabs', loadComponent: () => import('./tabs-demo').then((module) => module.TabsDemo) },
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
  { path: 'radio', loadComponent: () => import('./radio-demo').then((module) => module.RadioDemo) },
  {
    path: 'slider',
    loadComponent: () => import('./slider-demo').then((module) => module.SliderDemo),
  },
  {
    path: 'data-view',
    loadComponent: () => import('./data-view-demo').then((module) => module.DataViewDemo),
  },
  { path: '', redirectTo: 'input', pathMatch: 'full' },
  {
    path: 'input',
    loadComponent: () => import('./component-demo').then((module) => module.ComponentDemo),
  },
  {
    path: 'button',
    loadComponent: () => import('./button-demo').then((module) => module.ButtonDemo),
  },
  {
    path: 'password',
    loadComponent: () => import('./password-demo').then((module) => module.PasswordDemo),
  },
  {
    path: 'checkbox',
    loadComponent: () => import('./checkbox-demo').then((module) => module.CheckboxDemo),
  },
  {
    path: 'dropdown',
    loadComponent: () => import('./dropdown-demo').then((module) => module.DropdownDemo),
  },
  {
    path: 'switch',
    loadComponent: () => import('./switch-demo').then((module) => module.SwitchDemo),
  },
  {
    path: 'calendar',
    loadComponent: () => import('./calendar-demo').then((module) => module.CalendarDemo),
  },
  {
    path: 'textarea',
    loadComponent: () => import('./textarea-demo').then((module) => module.TextareaDemo),
  },
  {
    path: 'input-number',
    loadComponent: () => import('./input-number-demo').then((module) => module.InputNumberDemo),
  },
  {
    path: 'float-label',
    redirectTo: () => inject(Router).createUrlTree(['/input'], { fragment: 'float-label' }),
    pathMatch: 'full',
  },
  { path: '**', component: NotFound, title: 'Page not found | Avero UI' },
];

export const routes: Routes = componentRoutes.map((route) => ({
  ...route,
  ...(route.path && Object.hasOwn(pages, route.path)
    ? { title: `${pages[route.path].name} | Avero UI Angular Components` }
    : {}),
}));
