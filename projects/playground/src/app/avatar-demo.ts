import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AvAvatar, AvAvatarGroup } from 'avero-ui/avatar';

@Component({
  selector: 'app-avatar-demo',
  imports: [AvAvatar, AvAvatarGroup, RouterLink],
  templateUrl: './avatar-demo.html',
  styleUrls: ['./component-demo.scss', './avatar-demo.scss'],
})
export class AvatarDemo {
  protected readonly sizes = ['xlarge', 'large', 'normal'] as const;
  protected readonly people = [
    { name: 'Amy Elsner', initials: 'AE', image: 'amyelsner.png' },
    { name: 'Asiya Javayant', initials: 'AJ', image: 'asiyajavayant.png' },
    { name: 'Onyama Limba', initials: 'OL', image: 'onyamalimba.png' },
    { name: 'Ioni Bowcher', initials: 'IB', image: 'ionibowcher.png' },
    { name: 'Xue Feng', initials: 'XF', image: 'xuxuefeng.png' },
  ];
  protected readonly imageRoot = 'https://primefaces.org/cdn/primeng/images/demo/avatar/';
  protected readonly example = `import { AvAvatar, AvAvatarGroup } from 'avero-ui';

<av-avatar label="AE" ariaLabel="Amy Elsner" size="large" shape="circle" />
<av-avatar image="amy.jpg" label="AE" imageAlt="Amy Elsner" />
<av-avatar ariaLabel="Team">
  <ng-template #icon><span aria-hidden="true">◎</span></ng-template>
</av-avatar>

<av-avatar-group ariaLabel="Project team">
  <av-avatar label="AE" ariaLabel="Amy Elsner" shape="circle" />
  <av-avatar label="AJ" ariaLabel="Asiya Javayant" shape="circle" />
  <av-avatar label="+2" ariaLabel="2 more team members" shape="circle" />
</av-avatar-group>`;
}
