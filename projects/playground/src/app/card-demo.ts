import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvCard, AvCardHeader, AvCardTitle, AvCardSubtitle, AvCardFooter } from 'avero-ui/card';
import { AvButton } from 'avero-ui/button';

@Component({
  selector: 'app-card-demo',
  imports: [RouterLink, AvCard, AvCardHeader, AvCardTitle, AvCardSubtitle, AvCardFooter, AvButton],
  templateUrl: './card-demo.html',
  styleUrls: ['./component-demo.scss', './card-demo.scss'],
})
export class CardDemo {
  protected readonly saved = signal(false);
  protected readonly event = signal('Save the project to add it to your collection.');
  protected save(): void {
    this.saved.set(!this.saved());
    this.event.set(
      this.saved() ? 'Project saved to your collection.' : 'Project removed from your collection.',
    );
  }
  protected readonly snippet = `<av-card header="Project overview" subHeader="Design workspace">
  <ng-template avCardHeader>
    <img src="project-cover.jpg" alt="Project preview" />
  </ng-template>
  <p>Your project details go here.</p>
  <ng-template avCardFooter>
    <button avButton (click)="save()">Save project</button>
  </ng-template>
</av-card>`;
}
