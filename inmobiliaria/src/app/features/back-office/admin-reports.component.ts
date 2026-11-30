import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CommonModule } from '@angular/common';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { ApiClientService } from '../../core/services/api-client.service';
import { AuthService } from '../../core/services/auth.service';

interface ReportDefinition {
  key: string;
  label: string;
  endpoint: string;
  requiredFields?: string[];
  exportType?: string;
}
type ReportRow = Record<string, unknown>;

const REPORTS: ReportDefinition[] = [
  { key: 'casas', label: 'Casas disponibles por ciudad y precio', endpoint: 'reportes/casas-disponibles', requiredFields: ['ciudad'], exportType: 'casas' },
  { key: 'alquilados', label: 'Inmuebles actualmente alquilados', endpoint: 'reportes/inmuebles-alquilados', exportType: 'alquilados' },
  { key: 'vencimientos', label: 'Contratos próximos a vencer', endpoint: 'reportes/contratos-proximos', exportType: 'vencimientos' },
  { key: 'mora', label: 'Arrendatarios con pagos vencidos', endpoint: 'reportes/arrendatarios-mora', exportType: 'mora' },
  { key: 'ingresos', label: 'Ingresos por período', endpoint: 'reportes/ingresos', requiredFields: ['desde', 'hasta'], exportType: 'ingresos' },
  { key: 'historial', label: 'Historial de alquileres por inmueble', endpoint: 'reportes/historial-inmueble', requiredFields: ['inmuebleId'], exportType: 'historial' },
  { key: 'oficinas', label: 'Oficinas con más contratos activos', endpoint: 'reportes/oficinas-contratos', exportType: 'oficinas' },
  { key: 'pendientes', label: 'Pagos pendientes por arrendatario', endpoint: 'reportes/pagos-pendientes', requiredFields: ['arrendatarioId'], exportType: 'pendientes' },
  { key: 'ocupacion', label: 'Ocupación de inmuebles por período', endpoint: 'reportes/ocupacion', requiredFields: ['desde', 'hasta'], exportType: 'ocupacion' },
  { key: 'garantias', label: 'Garantías pendientes de devolución', endpoint: 'reportes/garantias-pendientes', exportType: 'garantias' },
  { key: 'estado-cuenta', label: 'Estado de cuenta de arrendatario', endpoint: 'reportes/estado-cuenta', requiredFields: ['arrendatarioId'], exportType: 'estado-cuenta' }
];

@Component({
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, MatButtonModule, MatCardModule, MatFormFieldModule, MatIconModule, MatInputModule, MatProgressSpinnerModule, MatSelectModule],
  templateUrl: './admin-reports.component.html',
  styleUrl: './admin-reports.component.css'
})
export class AdminReportsComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiClientService);
  private readonly auth = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  readonly availableReports = computed(() => this.auth.role() === 'ADMIN'
    ? REPORTS
    : REPORTS.filter((report) => report.key !== 'garantias'));
  readonly reportKey = signal('casas');
  readonly reportTitle = signal('Consultas avanzadas');
  readonly rows = signal<ReportRow[]>([]);
  readonly columns = signal<string[]>([]);
  readonly loading = signal(false);
  readonly downloading = signal(false);
  readonly error = signal('');
  readonly searched = signal(false);
  readonly currentReportHasExport = signal(false);
  readonly form = new FormGroup({
    ciudad: new FormControl('', { nonNullable: true }),
    precioMin: new FormControl<number | null>(null, Validators.min(0)),
    precioMax: new FormControl<number | null>(null, Validators.min(0)),
    desde: new FormControl('', { nonNullable: true }),
    hasta: new FormControl('', { nonNullable: true }),
    inmuebleId: new FormControl('', { nonNullable: true }),
    arrendatarioId: new FormControl('', { nonNullable: true })
  });

  ngOnInit(): void {
    this.reportTitle.set(this.route.snapshot.data['title'] ?? 'Consultas avanzadas');
    this.updateValidators();
  }

  selectReport(key: string): void {
    this.reportKey.set(key);
    this.rows.set([]);
    this.columns.set([]);
    this.error.set('');
    this.searched.set(false);
    this.updateValidators();
  }

  run(): void {
    const report = REPORTS.find((item) => item.key === this.reportKey());
    if (!report || (report.key === 'garantias' && this.auth.role() !== 'ADMIN')) return;
    this.updateValidators();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const values = this.form.getRawValue();
    const params: Record<string, string | number | undefined> = {};
    if (report.key === 'casas') {
      params['ciudad'] = values.ciudad || undefined;
      params['precioMin'] = values.precioMin ?? undefined;
      params['precioMax'] = values.precioMax ?? undefined;
    }
    if (report.key === 'ingresos' || report.key === 'ocupacion') {
      params['desde'] = values.desde || undefined;
      params['hasta'] = values.hasta || undefined;
    }
    if (report.key === 'historial') params['inmuebleId'] = values.inmuebleId || undefined;
    if (report.key === 'pendientes' || report.key === 'estado-cuenta') params['arrendatarioId'] = values.arrendatarioId || undefined;
    const endpoint = report.key === 'historial'
      ? `${report.endpoint}/${encodeURIComponent(values.inmuebleId)}`
      : report.endpoint;
    if (typeof params['precioMin'] === 'number' && typeof params['precioMax'] === 'number' && params['precioMin'] > params['precioMax']) {
      this.error.set('El precio mínimo no puede superar el precio máximo.');
      return;
    }
    this.loading.set(true);
    this.error.set('');
    this.searched.set(true);
    this.api.get<ReportRow[] | { items: ReportRow[] } | ReportRow>(endpoint, params).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => {
        const rows = Array.isArray(result) ? result : 'items' in result && Array.isArray(result.items) ? result.items : [result];
        this.rows.set(rows);
        this.columns.set(rows[0] ? Object.keys(rows[0]) : []);
        this.loading.set(false);
      },
      error: () => {
        this.loading.set(false);
        this.error.set('No se pudo ejecutar la consulta. Verifica los filtros, el servidor y los permisos.');
      }
    });
  }

  export(): void {
    const report = REPORTS.find((item) => item.key === this.reportKey());
    if (!report?.exportType || (report.key === 'garantias' && this.auth.role() !== 'ADMIN')) return;
    this.downloading.set(true);
    this.api.download('reportes/exportar', {
      tipo: report.exportType,
      formato: 'xlsx',
      desde: this.form.controls.desde.value || undefined,
      hasta: this.form.controls.hasta.value || undefined,
      ciudad: this.form.controls.ciudad.value || undefined,
      precioMin: this.form.controls.precioMin.value ?? undefined,
      precioMax: this.form.controls.precioMax.value ?? undefined,
      inmuebleId: this.form.controls.inmuebleId.value || undefined,
      arrendatarioId: this.form.controls.arrendatarioId.value || undefined
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (file) => {
          const url = URL.createObjectURL(file);
          const link = document.createElement('a');
          link.href = url;
          link.download = `${report.exportType}-${new Date().toISOString().slice(0, 10)}.xlsx`;
          link.click();
          URL.revokeObjectURL(url);
          this.downloading.set(false);
        },
        error: () => {
          this.downloading.set(false);
          this.error.set('No se pudo generar la exportación Excel.');
        }
      });
  }

  format(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  private updateValidators(): void {
    const report = REPORTS.find((item) => item.key === this.reportKey());
    this.currentReportHasExport.set(Boolean(report?.exportType));
    const fields = ['ciudad', 'precioMin', 'precioMax', 'desde', 'hasta', 'inmuebleId', 'arrendatarioId'] as const;
    for (const field of fields) {
      const validators = field === 'precioMin' || field === 'precioMax' ? [Validators.min(0)] : [];
      if (report?.requiredFields?.includes(field)) validators.push(Validators.required);
      this.form.controls[field].setValidators(validators);
      this.form.controls[field].updateValueAndValidity({ emitEvent: false });
    }
  }
}
