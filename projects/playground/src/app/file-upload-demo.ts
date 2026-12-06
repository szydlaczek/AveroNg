import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvButton } from 'avero-ui/button';
import { AvFileUpload, AvFileUploadRequest } from 'avero-ui/file-upload';

@Component({
  selector: 'app-file-upload-demo',
  imports: [RouterLink, AvButton, AvFileUpload],
  templateUrl: './file-upload-demo.html',
  styleUrls: ['./component-demo.scss', './file-upload-demo.scss'],
})
export class FileUploadDemo {
  protected readonly status = signal('Ready for your next idea.');
  protected readonly snippet = `import { AvFileUpload } from 'avero-ui';

// Add AvFileUpload to your standalone component imports.`;
  protected readonly markup = `<av-file-upload name="documents[]" url="/api/upload"
  [multiple]="true" accept="image/*,.pdf" [maxFileSize]="5000000"
  [fileLimit]="5" (onUpload)="onUploaded($event)" />`;
  protected readonly customSnippet = `<av-file-upload [customUpload]="true"
  (uploadHandler)="sendFiles($event)" />

// Your handler receives files, signal, progress, complete and error.
// Respect signal for cancellation; call complete(response) or error(message).
// HTTP mode sends multipart FormData. Do not set Content-Type manually.`;

  protected simulate(request: AvFileUploadRequest): void {
    this.status.set('Simulating upload locally…');
    let progress = 0;
    const timer = setInterval(() => {
      progress += 20;
      request.progress(progress);
      if (progress >= 100) {
        clearInterval(timer);
        request.signal.removeEventListener('abort', cancel);
        request.complete({ simulated: true });
        this.status.set(
          `${request.files.length} file(s) completed in this demo. Nothing was sent to a server.`,
        );
      }
    }, 220);
    const cancel = () => {
      clearInterval(timer);
      this.status.set('Demo upload cancelled.');
    };
    request.signal.addEventListener('abort', cancel, { once: true });
  }
}
