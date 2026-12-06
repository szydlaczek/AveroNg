import { ChangeDetectionStrategy, Component } from '@angular/core';
import { AvChart, type AvChartData, type AvChartOptions } from 'avero-ui';

@Component({
  selector: 'app-metrics-page',
  imports: [AvChart],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <h1>Quarterly revenue</h1>
    <av-chart
      type="bar"
      [data]="data"
      [options]="options"
      height="320px"
      ariaLabel="Quarterly revenue in thousands"
    />
    <p>Revenue: Q1 42, Q2 58, Q3 73, Q4 91 thousand.</p>
  `,
})
export class MetricsPage {
  readonly data: AvChartData = {
    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
    datasets: [{ label: 'Revenue', data: [42, 58, 73, 91], backgroundColor: '#0f766e' }],
  };
  readonly options: AvChartOptions = {
    animation: false,
    scales: { y: { beginAtZero: true } },
  };
}

