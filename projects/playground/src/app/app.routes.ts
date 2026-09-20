import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { ComponentDemo } from './component-demo';
import { ButtonDemo } from './button-demo';
import { PasswordDemo } from './password-demo';

export const routes: Routes = [
  { path: '', redirectTo: 'input', pathMatch: 'full' },
  { path: 'input', component: ComponentDemo },
  { path: 'button', component: ButtonDemo },
  { path: 'password', component: PasswordDemo },
  {
    path: 'float-label',
    redirectTo: () => inject(Router).createUrlTree(['/input'], { fragment: 'float-label' }),
    pathMatch: 'full',
  },
  { path: '**', redirectTo: 'input' },
];
