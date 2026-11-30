import {
  AfterViewInit,
  Component,
  ElementRef,
  ViewChild,
  computed,
  effect,
  inject,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { Chart } from 'chart.js/auto';
import { InmueblesService } from '../../core/services/inmuebles.service';
import { VisitasService } from '../../core/services/visitas.service';

@Component({
  standalone: true,
  imports: [RouterLink],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements AfterViewInit {
  readonly properties = inject(InmueblesService);
  readonly visitsService = inject(VisitasService);
  @ViewChild('cityChart') private cityCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('typeChart') private typeCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('visitChart') private visitCanvas?: ElementRef<HTMLCanvasElement>;
  private charts: Chart[] = [];

  readonly total = computed(() => this.properties.inmuebles().length);
  readonly available = computed(
    () => this.properties.inmuebles().filter((item) => item.estado === 'disponible').length,
  );
  readonly forSale = computed(
    () => this.properties.inmuebles().filter((item) => item.modalidad.includes('venta')).length,
  );
  readonly forRent = computed(
    () => this.properties.inmuebles().filter((item) => item.modalidad.includes('alquiler')).length,
  );
  readonly visits = computed(() => this.visitsService.visitas().length);

  constructor() {
    effect(() => {
      this.properties.inmuebles();
      this.visitsService.visitas();
      queueMicrotask(() => this.renderCharts());
    });
  }

  ngAfterViewInit(): void {
    this.renderCharts();
  }

  private renderCharts(): void {
    if (!this.cityCanvas || !this.typeCanvas || !this.visitCanvas) return;
    this.charts.forEach((chart) => chart.destroy());
    const properties = this.properties.inmuebles();
    const visits = this.visitsService.visitas();
    const countBy = (values: string[]) =>
      values.reduce<Record<string, number>>(
        (accumulator, value) => ({ ...accumulator, [value]: (accumulator[value] ?? 0) + 1 }),
        {},
      );
    const city = countBy(properties.map((item) => item.ciudad));
    const type = countBy(properties.map((item) => item.tipo));
    const visit = countBy(visits.map((item) => item.estado));
    const options = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { position: 'bottom' as const } },
    };
    this.charts = [
      new Chart(this.cityCanvas.nativeElement, {
        type: 'bar',
        data: {
          labels: Object.keys(city),
          datasets: [{ label: 'Inmuebles', data: Object.values(city), backgroundColor: '#fca311' }],
        },
        options,
      }),
      new Chart(this.typeCanvas.nativeElement, {
        type: 'doughnut',
        data: {
          labels: Object.keys(type),
          datasets: [
            {
              label: 'Inmuebles',
              data: Object.values(type),
              backgroundColor: ['#14213d', '#fca311', '#2a9d8f', '#e76f51', '#457b9d', '#8d99ae'],
            },
          ],
        },
        options,
      }),
      new Chart(this.visitCanvas.nativeElement, {
        type: 'pie',
        data: {
          labels: Object.keys(visit),
          datasets: [
            {
              label: 'Visitas',
              data: Object.values(visit),
              backgroundColor: ['#2a9d8f', '#fca311', '#b42318'],
            },
          ],
        },
        options,
      }),
    ];
  }
}
