import { AfterViewInit, ChangeDetectorRef, Component, DestroyRef, ElementRef, OnDestroy, ViewChild, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Chart, registerables } from 'chart.js';
import { CommonModule } from '@angular/common';
import { MatCardModule } from '@angular/material/card';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { ApiClientService } from '../../core/services/api-client.service';
import { DashboardSummary } from '../../core/models/full-stack.model';

Chart.register(...registerables);

interface DashboardApi {
  inmuebles: { total: number; disponibles: number; alquilados: number; porcentajeOcupacion: number };
  contratos: { activos: number; proximos_a_vencer: number };
  pagos: { pendientes: number; vencidos: number; ingresos: number };
  garantias: { porDevolver: number };
  graficos: {
    ingresosUltimosSeisMeses: Array<{ mes: string; valor: number }>;
    inmueblesPorEstado: Array<{ estado: string; total: number }>;
    contratosPorCiudad: Array<{ ciudad: string; contratos: number }>;
    cobradoVsPendiente: Array<{ tipo: string; valor: number }>;
    alquiladosPorOficina: Array<{ oficina: string; inmuebles_alquilados: number }>;
  };
}

@Component({
  standalone: true,
  imports: [CommonModule, MatCardModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent implements AfterViewInit, OnDestroy {
  private readonly api = inject(ApiClientService);
  private readonly changeDetector = inject(ChangeDetectorRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly charts: Chart[] = [];
  readonly summary = signal<DashboardSummary | null>(null);
  readonly loading = signal(true);
  readonly error = signal('');

  @ViewChild('incomeChart') private incomeCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('statusChart') private statusCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('cityChart') private cityCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('paymentChart') private paymentCanvas?: ElementRef<HTMLCanvasElement>;
  @ViewChild('officeChart') private officeCanvas?: ElementRef<HTMLCanvasElement>;

  ngAfterViewInit(): void {
    this.api.get<DashboardApi>('dashboard').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => {
        const summary = this.toDashboardSummary(result);
        this.summary.set(summary);
        this.loading.set(false);
        this.changeDetector.detectChanges();
        this.renderCharts(summary);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('No se pudo cargar el dashboard. Comprueba que el backend esté ejecutándose.');
      }
    });
  }

  ngOnDestroy(): void {
    this.charts.forEach((chart) => chart.destroy());
  }

  private renderCharts(summary: DashboardSummary): void {
    this.charts.forEach((chart) => chart.destroy());
    this.charts.length = 0;
    this.addChart(this.incomeCanvas, 'bar', summary.ingresosUltimosSeisMeses.map((item) => item.mes), [
      { label: 'Ingresos', data: summary.ingresosUltimosSeisMeses.map((item) => item.ingresos), backgroundColor: '#f4a62a', borderRadius: 7 }
    ]);
    this.addChart(this.statusCanvas, 'doughnut', summary.inmueblesPorEstado.map((item) => item.estado), [
      { label: 'Inmuebles', data: summary.inmueblesPorEstado.map((item) => item.total), backgroundColor: ['#f4a62a', '#5474c4', '#50a184', '#da7770', '#a990ce'] }
    ]);
    this.addChart(this.cityCanvas, 'bar', summary.contratosPorCiudad.map((item) => item.ciudad), [
      { label: 'Contratos', data: summary.contratosPorCiudad.map((item) => item.total), backgroundColor: '#5474c4', borderRadius: 7 }
    ]);
    this.addChart(this.paymentCanvas, 'doughnut', summary.cobradoPendiente.map((item) => item.estado), [
      { label: 'Pagos', data: summary.cobradoPendiente.map((item) => item.total), backgroundColor: ['#50a184', '#f4a62a'] }
    ]);
    this.addChart(this.officeCanvas, 'bar', summary.alquileresPorOficina.map((item) => item.oficina), [
      { label: 'Inmuebles alquilados', data: summary.alquileresPorOficina.map((item) => item.total), backgroundColor: '#a990ce', borderRadius: 7 }
    ]);
  }

  private toDashboardSummary(result: DashboardApi): DashboardSummary {
    return {
      totalInmuebles: Number(result.inmuebles.total),
      disponibles: Number(result.inmuebles.disponibles),
      alquilados: Number(result.inmuebles.alquilados),
      porcentajeOcupacion: Number(result.inmuebles.porcentajeOcupacion),
      contratosActivos: Number(result.contratos.activos),
      contratosPorVencer: Number(result.contratos.proximos_a_vencer),
      ingresosMensuales: Number(result.pagos.ingresos),
      pagosPendientes: Number(result.pagos.pendientes),
      pagosVencidos: Number(result.pagos.vencidos),
      garantiasPorDevolver: Number(result.garantias.porDevolver),
      ingresosUltimosSeisMeses: result.graficos.ingresosUltimosSeisMeses.map((item) => ({
        mes: item.mes,
        ingresos: Number(item.valor)
      })),
      inmueblesPorEstado: result.graficos.inmueblesPorEstado.map((item) => ({
        estado: item.estado,
        total: Number(item.total)
      })),
      contratosPorCiudad: result.graficos.contratosPorCiudad.map((item) => ({
        ciudad: item.ciudad,
        total: Number(item.contratos)
      })),
      cobradoPendiente: result.graficos.cobradoVsPendiente.map((item) => ({
        estado: item.tipo,
        total: Number(item.valor)
      })),
      alquileresPorOficina: result.graficos.alquiladosPorOficina.map((item) => ({
        oficina: item.oficina,
        total: Number(item.inmuebles_alquilados)
      }))
    };
  }

  private addChart(
    canvas: ElementRef<HTMLCanvasElement> | undefined,
    type: 'bar' | 'doughnut',
    labels: string[],
    datasets: Array<{ label: string; data: number[]; backgroundColor: string | string[]; borderRadius?: number }>
  ): void {
    if (!canvas) return;
    const chart = new Chart(canvas.nativeElement, {
      type,
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: type === 'doughnut', position: 'bottom' } },
        scales: type === 'bar' ? { y: { beginAtZero: true, grid: { color: '#edf0f5' } }, x: { grid: { display: false } } } : undefined
      }
    });
    this.charts.push(chart);
  }
}
