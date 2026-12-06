import { Component, ElementRef, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvAutoFocus } from 'avero-ui/auto-focus';
import { AvButton } from 'avero-ui/button';
import { AvInput } from 'avero-ui/input';

@Component({
  selector: 'app-auto-focus-demo',
  imports: [AvAutoFocus, AvButton, AvInput, RouterLink],
  templateUrl: './auto-focus-demo.html',
  styleUrls: ['./component-demo.scss', './auto-focus-demo.scss'],
})
export class AutoFocusDemo {
  private readonly editorTrigger = viewChild<unknown, ElementRef<HTMLButtonElement>>('editorTrigger', { read: ElementRef });
  protected closeEditor(): void { this.visible.set(false); this.editorTrigger()?.nativeElement.focus(); }
  protected readonly visible = signal(false);
  protected readonly enabled = signal(false);
  protected readonly example = `import { AvAutoFocus, AvInput } from 'avero-ui';

<input avInput avAutoFocus aria-label="Search" placeholder="Automatically focused" />

@if (showEditor) {
  <input avInput avAutoFocus aria-label="Project name" />
}

<input avInput [avAutoFocus]="enabled" [preventScroll]="true"
  aria-label="Controlled focus" />`;
}


