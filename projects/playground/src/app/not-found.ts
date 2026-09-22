import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template:
    '<main><h1>Page not found</h1><p>This documentation page does not exist.</p><a routerLink="/input">Browse components</a></main>',
})
export class NotFound {}
