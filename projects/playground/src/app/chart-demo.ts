import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ThemeService } from './theme.service';
import { AvButton } from 'avero-ui/button';
import { AvChart, AvChartData, AvChartOptions, AvChartSelectEvent, AvChartType } from 'avero-ui/chart';

interface Example {
  id: string;
  title: string;
  description: string;
  type: AvChartType;
  data: AvChartData;
  options: AvChartOptions;
}
const teal = '#0f766e',
  mint = '#5eae91',
  blue = '#4f75b5',
  amber = '#d99a38';
const labels = ['January', 'February', 'March', 'April', 'May', 'June'];
const options: AvChartOptions = { animation: false, plugins: { legend: { position: 'bottom' } } };
const doughnutOptions = { ...options, cutout: '65%' };
const cartesian: AvChartOptions = { ...options, scales: { y: { beginAtZero: true } } };
const sales: AvChartData = {
  labels,
  datasets: [
    { label: 'Online', data: [45, 62, 54, 78, 86, 98], backgroundColor: teal, borderColor: teal },
    { label: 'Retail', data: [32, 40, 48, 52, 61, 68], backgroundColor: mint, borderColor: mint },
  ],
};
const share: AvChartData = {
  labels: ['Direct', 'Search', 'Social', 'Email'],
  datasets: [
    {
      label: 'Visits',
      data: [35, 30, 20, 15],
      backgroundColor: [teal, mint, blue, amber],
      borderWidth: 2,
    },
  ],
};

@Component({
  selector: 'app-chart-demo',
  imports: [AvChart, AvButton, RouterLink],
  templateUrl: './chart-demo.html',
  styleUrls: ['./component-demo.scss', './chart-demo.scss'],
})
export class ChartDemo {
  private readonly theme = inject(ThemeService);
  protected readonly status = signal('Select a bar to inspect its value.');
  protected readonly basic = signal<AvChartData>({
    labels: ['Q1', 'Q2', 'Q3', 'Q4'],
    datasets: [
      {
        label: 'Revenue',
        data: [42, 58, 73, 91],
        backgroundColor: [teal, mint, blue, amber],
        borderRadius: 6,
      },
    ],
  });
  private readonly themedBasicOptions = computed(() =>
    this.chartOptions(cartesian, 'bar', this.theme.theme() === 'dark'),
  );
  protected get basicOptions(): AvChartOptions {
    return this.themedBasicOptions();
  }
  private readonly exampleDefinitions: Example[] = [
    {
      id: 'pie',
      title: 'Pie',
      description: 'Compare the contribution of each traffic source.',
      type: 'pie',
      data: share,
      options,
    },
    {
      id: 'doughnut',
      title: 'Doughnut',
      description: 'The same proportions with a hollow center.',
      type: 'doughnut',
      data: share,
      options: doughnutOptions,
    },
    {
      id: 'vertical-bar',
      title: 'Vertical Bar',
      description: 'Compare online and retail sales across six months.',
      type: 'bar',
      data: sales,
      options: cartesian,
    },
    {
      id: 'horizontal-bar',
      title: 'Horizontal Bar',
      description: 'Place categories on the vertical axis with indexAxis: y.',
      type: 'bar',
      data: sales,
      options: { ...options, indexAxis: 'y', scales: { x: { beginAtZero: true } } },
    },
    {
      id: 'stacked-bar',
      title: 'Stacked Bar',
      description: 'Combine both sales channels into a monthly total.',
      type: 'bar',
      data: sales,
      options: {
        ...options,
        scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } },
      },
    },
    {
      id: 'line',
      title: 'Line',
      description: 'Track the evolution of both sales channels.',
      type: 'line',
      data: sales,
      options: cartesian,
    },
    {
      id: 'multi-axis',
      title: 'MultiAxis',
      description: 'Show revenue and conversion rate using independent axes.',
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Revenue',
            data: [45, 62, 54, 78, 86, 98],
            borderColor: teal,
            backgroundColor: teal,
            yAxisID: 'y',
          },
          {
            label: 'Conversion (%)',
            data: [2.4, 3.1, 2.8, 3.9, 4.2, 4.8],
            borderColor: amber,
            backgroundColor: amber,
            yAxisID: 'y1',
          },
        ],
      },
      options: {
        ...options,
        scales: {
          y: { beginAtZero: true, title: { display: true, text: 'Revenue' } },
          y1: {
            position: 'right',
            beginAtZero: true,
            grid: { drawOnChartArea: false },
            title: { display: true, text: 'Conversion (%)' },
          },
        },
      },
    },
    {
      id: 'line-styles',
      title: 'Line Styles',
      description: 'Use filled areas, curves and dashed lines to distinguish series.',
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Actual',
            data: [45, 62, 54, 78, 86, 98],
            fill: true,
            tension: 0.35,
            borderColor: teal,
            backgroundColor: '#0f766e26',
          },
          {
            label: 'Target',
            data: [50, 60, 70, 80, 90, 100],
            borderDash: [6, 4],
            borderColor: blue,
            backgroundColor: blue,
          },
        ],
      },
      options: cartesian,
    },
    {
      id: 'polar-area',
      title: 'Polar Area',
      description: 'Equal angles with radii proportional to the traffic share.',
      type: 'polarArea',
      data: share,
      options,
    },
    {
      id: 'radar',
      title: 'Radar',
      description: 'Compare two teams across five skills.',
      type: 'radar',
      data: {
        labels: ['Design', 'Delivery', 'Quality', 'Support', 'Research'],
        datasets: [
          {
            label: 'Team A',
            data: [85, 72, 90, 78, 65],
            borderColor: teal,
            backgroundColor: '#0f766e33',
          },
          {
            label: 'Team B',
            data: [70, 88, 75, 82, 92],
            borderColor: blue,
            backgroundColor: '#4f75b533',
          },
        ],
      },
      options: { ...options, scales: { r: { beginAtZero: true, max: 100 } } },
    },
    {
      id: 'combo',
      title: 'Combo',
      description: 'Combine a line target and monthly bars in one chart.',
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            type: 'line',
            label: 'Target',
            data: [50, 60, 70, 80, 90, 100],
            borderColor: amber,
            backgroundColor: amber,
            order: 0,
          },
          {
            type: 'bar',
            label: 'Revenue',
            data: [45, 62, 54, 78, 86, 98],
            backgroundColor: teal,
            order: 1,
          },
        ],
      },
      options: cartesian,
    },
  ];
  private readonly themedExamples = computed(() => {
    const dark = this.theme.theme() === 'dark';
    return this.exampleDefinitions.map((example) => ({
      ...example,
      options: this.chartOptions(example.options, example.type, dark),
    }));
  });
  protected get examples(): Example[] {
    return this.themedExamples();
  }

  // Canvas colors need concrete values; CSS variables cannot color Chart.js labels and grids.
  private chartOptions(base: AvChartOptions, type: AvChartType, dark: boolean): AvChartOptions {
    const text = dark ? '#a1a1aa' : '#64748b';
    const grid = dark ? '#303036' : '#dfe7e4';
    const surface = dark ? '#18181b' : '#ffffff';
    const radial = type === 'radar' || type === 'polarArea';
    const axes = radial ? ['r'] : type === 'pie' || type === 'doughnut' ? [] : ['x', 'y'];
    const scales = { ...base.scales };
    for (const name of new Set([...Object.keys(scales), ...axes])) {
      const scale = scales[name] ?? {};
      scales[name] = {
        ...scale,
        border: { color: grid, ...('border' in scale ? scale.border : {}) },
        grid: { color: grid, ...scale.grid },
        ticks: { color: text, backdropColor: surface, ...scale.ticks },
        title: { color: text, ...('title' in scale ? scale.title : {}) },
        ...(name === 'r'
          ? {
              angleLines: { color: grid, ...('angleLines' in scale ? scale.angleLines : {}) },
              pointLabels: { color: text, ...('pointLabels' in scale ? scale.pointLabels : {}) },
            }
          : {}),
      };
    }
    return {
      ...base,
      color: text,
      borderColor: surface,
      plugins: {
        ...base.plugins,
        legend: {
          ...base.plugins?.legend,
          labels: { color: text, ...base.plugins?.legend?.labels },
        },
        title: { color: text, ...base.plugins?.title },
        subtitle: { color: text, ...base.plugins?.subtitle },
      },
      scales,
    };
  }

  protected updateData(): void {
    this.basic.update((data) => ({
      ...data,
      datasets: data.datasets.map((dataset) => ({
        ...dataset,
        data: dataset.data.map((value) => Number(value) + 5),
      })),
    }));
    this.status.set('Revenue increased by 5 in every quarter.');
  }
  protected select(event: AvChartSelectEvent): void {
    const data = this.basic();
    this.status.set(
      `${data.labels?.[event.index]}: ${data.datasets[event.datasetIndex].data[event.index]} revenue.`,
    );
  }
  protected readonly install = 'npm install chart.js';
  protected readonly snippet = `import { AvChart, AvChartData, AvChartOptions } from 'avero-ui';

data: AvChartData = {
  labels: ['Q1', 'Q2', 'Q3', 'Q4'],
  datasets: [{ label: 'Revenue', data: [42, 58, 73, 91] }]
};
options: AvChartOptions = { scales: { y: { beginAtZero: true } } };

<av-chart type="bar" [data]="data" [options]="options"
  height="320px" ariaLabel="Quarterly revenue"
  (onDataSelect)="select($event)" />`;
}
