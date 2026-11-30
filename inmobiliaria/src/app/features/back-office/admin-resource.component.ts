import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatCardModule } from '@angular/material/card';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTableModule } from '@angular/material/table';
import { ApiClientService } from '../../core/services/api-client.service';
import { AuthService } from '../../core/services/auth.service';
import { ApiPage } from '../../core/models/full-stack.model';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { UploadsService } from '../../core/services/uploads.service';

type FieldKind = 'text' | 'number' | 'date' | 'datetime-local' | 'email' | 'password' | 'select';
interface FieldOption { value: string; label: string }
interface ResourceField { key: string; label: string; kind?: FieldKind; required?: boolean; min?: number; options?: FieldOption[]; relation?: string }
interface ResourceConfig { endpoint: string; title: string; singular: string; fields: ResourceField[]; columns: string[] }
type ApiRecord = Record<string, unknown>;

const ESTADOS_CONTRATO: FieldOption[] = [
  { value: 'pendiente', label: 'Pendiente' }, { value: 'activo', label: 'Activo' },
  { value: 'finalizado', label: 'Finalizado' }, { value: 'cancelado', label: 'Cancelado' }
];
const TIPOS_INMUEBLE: FieldOption[] = [
  { value: 'casa', label: 'Casa' }, { value: 'departamento', label: 'Departamento' },
  { value: 'villa', label: 'Villa' }, { value: 'terreno', label: 'Terreno' },
  { value: 'local-comercial', label: 'Local comercial' }, { value: 'oficina', label: 'Oficina' }
];
const MODALIDADES: FieldOption[] = [
  { value: 'venta', label: 'Venta' }, { value: 'alquiler', label: 'Alquiler' },
  { value: 'venta-alquiler', label: 'Venta y alquiler' }
];
const ESTADOS_INMUEBLE: FieldOption[] = [
  { value: 'disponible', label: 'Disponible' }, { value: 'reservado', label: 'Reservado' },
  { value: 'alquilado', label: 'Alquilado' }, { value: 'vendido', label: 'Vendido' },
  { value: 'mantenimiento', label: 'En mantenimiento' }
];
const RESOURCE_CONFIG: Record<string, ResourceConfig> = {
  inmuebles: {
    endpoint: 'inmuebles', title: 'Inmuebles', singular: 'inmueble',
    fields: [
      { key: 'referencia', label: 'Referencia', required: true }, { key: 'tipo', label: 'Tipo', kind: 'select', required: true, options: TIPOS_INMUEBLE },
      { key: 'modalidad', label: 'Modalidad', kind: 'select', required: true, options: MODALIDADES },
      { key: 'titulo', label: 'Título', required: true }, { key: 'descripcion', label: 'Descripción', required: true },
      { key: 'direccion', label: 'Dirección', required: true }, { key: 'ciudad', label: 'Ciudad', required: true },
      { key: 'provincia', label: 'Provincia', required: true },
      { key: 'canton', label: 'Cantón' }, { key: 'zona', label: 'Zona' },
      { key: 'superficie', label: 'Superficie (m²)', kind: 'number', required: true, min: 0 },
      { key: 'habitaciones', label: 'Habitaciones', kind: 'number', min: 0 }, { key: 'banos', label: 'Baños', kind: 'number', min: 0 },
      { key: 'caracteristicas', label: 'Características (separadas por coma)' },
      { key: 'precioVenta', label: 'Precio de venta', kind: 'number', min: 0.01 },
      { key: 'precioAlquiler', label: 'Canon mensual', kind: 'number', min: 0.01 },
      { key: 'piscina', label: 'Piscina', kind: 'select', options: [{ value: 'true', label: 'Sí' }, { value: 'false', label: 'No' }] },
      { key: 'jardin', label: 'Jardín', kind: 'select', options: [{ value: 'true', label: 'Sí' }, { value: 'false', label: 'No' }] },
      { key: 'estacionamientos', label: 'Estacionamientos', kind: 'number', min: 0 },
      { key: 'tieneBodega', label: 'Bodega', kind: 'select', options: [{ value: 'true', label: 'Sí' }, { value: 'false', label: 'No' }] },
      { key: 'tieneAcondicionamiento', label: 'Acondicionamiento', kind: 'select', options: [{ value: 'true', label: 'Sí' }, { value: 'false', label: 'No' }] },
      { key: 'alturaLocalMetros', label: 'Altura del local (m)', kind: 'number', min: 0 },
      { key: 'estado', label: 'Estado', kind: 'select', required: true, options: ESTADOS_INMUEBLE },
      { key: 'propietarioId', label: 'Propietario', kind: 'select', required: true, relation: 'propietarios' },
      { key: 'oficinaId', label: 'Oficina', kind: 'select', required: true, relation: 'oficinas' }
    ],
    columns: ['referencia', 'titulo', 'tipo', 'ciudad', 'modalidad', 'estado']
  },
  propietarios: {
    endpoint: 'propietarios', title: 'Propietarios', singular: 'propietario',
    fields: [
      { key: 'identificacion', label: 'Identificación', required: true }, { key: 'nombres', label: 'Nombres', required: true },
      { key: 'apellidos', label: 'Apellidos', required: true }, { key: 'telefono', label: 'Teléfono', required: true },
      { key: 'email', label: 'Correo', kind: 'email', required: true }, { key: 'direccion', label: 'Dirección', required: true }
    ],
    columns: ['identificacion', 'nombres', 'apellidos', 'telefono', 'email', 'activo']
  },
  oficinas: {
    endpoint: 'oficinas', title: 'Oficinas', singular: 'oficina',
    fields: [
      { key: 'nombre', label: 'Nombre', required: true }, { key: 'ciudad', label: 'Ciudad', required: true },
      { key: 'direccion', label: 'Dirección', required: true }, { key: 'telefono', label: 'Teléfono', required: true },
      { key: 'email', label: 'Correo', kind: 'email', required: true },
      { key: 'custodiaLlaves', label: 'Custodia de llaves', kind: 'select', required: true, options: [{ value: 'true', label: 'Sí' }, { value: 'false', label: 'No' }] }
    ],
    columns: ['nombre', 'ciudad', 'direccion', 'telefono', 'custodiaLlaves']
  },
  arrendatarios: {
    endpoint: 'arrendatarios', title: 'Arrendatarios', singular: 'arrendatario',
    fields: [
      { key: 'identificacion', label: 'Identificación', required: true },
      { key: 'nombres', label: 'Nombres', required: true },
      { key: 'apellidos', label: 'Apellidos', required: true },
      { key: 'telefono', label: 'Teléfono', required: true },
      { key: 'email', label: 'Correo', kind: 'email', required: true },
      { key: 'direccion', label: 'Dirección', required: true },
      { key: 'ocupacion', label: 'Ocupación' },
      { key: 'referencias', label: 'Referencias (separadas por coma)' },
      { key: 'estado', label: 'Estado', kind: 'select', required: true, options: [{ value: 'activo', label: 'Activo' }, { value: 'inactivo', label: 'Inactivo' }] }
    ],
    columns: ['identificacion', 'nombres', 'apellidos', 'telefono', 'email', 'estado']
  },
  contratos: {
    endpoint: 'contratos', title: 'Contratos de alquiler', singular: 'contrato',
    fields: [
      { key: 'codigo', label: 'Código', required: true }, { key: 'inmuebleId', label: 'Inmueble', kind: 'select', required: true, relation: 'inmuebles' },
      { key: 'propietarioId', label: 'Propietario', kind: 'select', relation: 'propietarios' },
      { key: 'arrendatarioId', label: 'Arrendatario', kind: 'select', required: true, relation: 'arrendatarios' },
      { key: 'oficinaId', label: 'Oficina', kind: 'select', relation: 'oficinas' }, { key: 'fechaInicio', label: 'Fecha de inicio', kind: 'date', required: true },
      { key: 'fechaFin', label: 'Fecha de fin', kind: 'date', required: true }, { key: 'canonMensual', label: 'Canon mensual', kind: 'number', required: true, min: 0.01 },
      { key: 'garantia', label: 'Garantía', kind: 'number', required: true, min: 0 }, { key: 'diaVencimiento', label: 'Día de vencimiento', kind: 'number', required: true, min: 1 },
      { key: 'condiciones', label: 'Condiciones', required: true }, { key: 'observaciones', label: 'Observaciones' },
      { key: 'estado', label: 'Estado', kind: 'select', required: true, options: ESTADOS_CONTRATO }
    ],
    columns: ['codigo', 'inmuebleId', 'arrendatarioId', 'fechaInicio', 'fechaFin', 'canonMensual', 'estado']
  },
  pagos: {
    endpoint: 'pagos', title: 'Pagos de alquiler', singular: 'pago',
    fields: [
      { key: 'contratoId', label: 'Contrato', kind: 'select', required: true, relation: 'contratos' },
      { key: 'periodo', label: 'Período (fecha del mes)', kind: 'date', required: true },
      { key: 'fechaVencimiento', label: 'Fecha de vencimiento', kind: 'date', required: true }
    ],
    columns: ['codigo', 'contratoId', 'periodo', 'fechaVencimiento', 'valorMensual', 'valorPagado', 'saldoPendiente', 'estado']
  },
  garantias: {
    endpoint: 'garantias', title: 'Garantías', singular: 'garantía',
    fields: [
      { key: 'contratoId', label: 'Contrato', kind: 'select', required: true, relation: 'contratos' },
      { key: 'valorRecibido', label: 'Valor recibido', kind: 'number', required: true, min: 0 }
    ],
    columns: ['contratoId', 'valorRecibido', 'valorDescontado', 'valorDevuelto', 'saldoPorDevolver']
  },
  visitas: {
    endpoint: 'visitas', title: 'Visitas', singular: 'visita',
    fields: [
      { key: 'inmuebleId', label: 'Inmueble', kind: 'select', required: true, relation: 'inmuebles' },
      { key: 'arrendatarioId', label: 'Arrendatario', kind: 'select', required: true, relation: 'arrendatarios' },
      { key: 'fechaHora', label: 'Fecha y hora', kind: 'datetime-local', required: true },
      { key: 'estado', label: 'Estado', kind: 'select', required: true, options: [
        { value: 'programada', label: 'Programada' }, { value: 'realizada', label: 'Realizada' }, { value: 'cancelada', label: 'Cancelada' }
      ] },
      { key: 'observaciones', label: 'Observaciones' }
    ],
    columns: ['inmuebleId', 'arrendatarioId', 'fechaHora', 'estado', 'observaciones']
  },
  usuarios: {
    endpoint: 'usuarios', title: 'Usuarios', singular: 'usuario',
    fields: [
      { key: 'nombres', label: 'Nombres', required: true }, { key: 'apellidos', label: 'Apellidos', required: true },
      { key: 'email', label: 'Correo', kind: 'email', required: true }, { key: 'password', label: 'Contraseña', kind: 'password', required: true, min: 8 },
      { key: 'rol', label: 'Rol', kind: 'select', required: true, options: [
        { value: 'admin', label: 'Administrador' }, { value: 'agente', label: 'Agente' }, { value: 'arrendatario', label: 'Arrendatario' }
      ] },
      { key: 'arrendatarioId', label: 'Arrendatario vinculado', kind: 'select', relation: 'arrendatarios' },
      { key: 'activo', label: 'Estado', kind: 'select', required: true, options: [{ value: 'true', label: 'Activo' }, { value: 'false', label: 'Inactivo' }] }
    ],
    columns: ['nombres', 'apellidos', 'email', 'rol', 'arrendatarioId', 'activo']
  }
};

@Component({
  standalone: true,
  imports: [
    ReactiveFormsModule, MatButtonModule, MatCardModule, MatCheckboxModule, MatFormFieldModule, MatIconModule, MatInputModule,
    MatDialogModule, MatPaginatorModule, MatProgressSpinnerModule, MatSelectModule, MatSnackBarModule, MatTableModule
  ],
  templateUrl: './admin-resource.component.html',
  styleUrl: './admin-resource.component.css'
})
export class AdminResourceComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiClientService);
  private readonly auth = inject(AuthService);
  readonly uploads = inject(UploadsService);
  private readonly snack = inject(MatSnackBar);
  private readonly dialog = inject(MatDialog);
  private readonly destroyRef = inject(DestroyRef);
  private config!: ResourceConfig;
  readonly rows = signal<ApiRecord[]>([]);
  readonly actionKind = signal<'payment' | 'guarantee' | null>(null);
  readonly actionRecord = signal<ApiRecord | null>(null);
  readonly guaranteeMovements = signal<ApiRecord[]>([]);
  readonly imageProperty = signal<ApiRecord | null>(null);
  readonly selectedImage = signal<File | null>(null);
  readonly imageIsPrimary = signal(false);
  readonly imageError = signal('');
  readonly loading = signal(false);
  readonly error = signal('');
  readonly editingId = signal<string | null>(null);
  readonly resourceKey = signal('');
  readonly form = new FormGroup<Record<string, FormControl<string | number>>>({});
  readonly pageIndex = signal(0);
  readonly pageSize = signal(10);
  readonly total = signal(0);
  readonly search = new FormControl('', { nonNullable: true });
  readonly displayedColumns = signal<string[]>([]);
  readonly configView = signal<ResourceConfig | null>(null);
  readonly actionForm = new FormGroup({
    value: new FormControl(0, { nonNullable: true, validators: [Validators.required, Validators.min(0.01)] }),
    paymentMethod: new FormControl('transferencia', { nonNullable: true, validators: [Validators.required] }),
    paymentDate: new FormControl(new Date().toISOString().slice(0, 10), { nonNullable: true }),
    receipt: new FormControl('', { nonNullable: true }),
    note: new FormControl('', { nonNullable: true }),
    guaranteeType: new FormControl('devolucion', { nonNullable: true, validators: [Validators.required] }),
    justification: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(5)] }),
    movementDate: new FormControl(new Date().toISOString().slice(0, 10), { nonNullable: true, validators: [Validators.required] })
  });

  ngOnInit(): void {
    const key = this.route.snapshot.data['resource'] as string;
    this.resourceKey.set(key);
    this.config = RESOURCE_CONFIG[key];
    this.configView.set(this.config);
    this.displayedColumns.set([...this.config.columns, 'actions']);
    for (const field of this.config.fields) {
      const validators = field.required ? [Validators.required] : [];
      if (field.kind === 'email') validators.push(Validators.email);
      if (field.kind === 'password' && field.min) validators.push(Validators.minLength(field.min));
      if (field.min !== undefined && field.kind === 'number') validators.push(Validators.min(field.min));
      this.form.addControl(field.key, new FormControl(field.kind === 'number' ? 0 : '', { nonNullable: true, validators }));
    }
    if (key === 'inmuebles') {
      this.form.controls['modalidad'].valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.updatePriceValidators());
      this.form.controls['tipo'].valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe(() => this.updateTypeValidators());
      this.updatePriceValidators();
      this.updateTypeValidators();
    }
    if (key === 'usuarios') {
      this.form.controls['rol'].valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((role) => {
        const tenantId = this.form.controls['arrendatarioId'];
        tenantId.setValidators(role === 'arrendatario' ? [Validators.required] : []);
        tenantId.updateValueAndValidity({ emitEvent: false });
      });
    }
    this.loadRelationOptions();
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set('');
    this.api.get<ApiPage<ApiRecord> | ApiRecord[]>(this.config.endpoint, {
      page: this.pageIndex() + 1,
      limit: this.pageSize(),
      search: this.search.value.trim() || undefined
    }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (result) => {
        const page = Array.isArray(result) ? { items: result, total: result.length } : result;
        this.rows.set(page.items);
        this.total.set(page.total);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(this.apiError(error, 'No se pudieron cargar los registros. Comprueba el servidor y los permisos de tu cuenta.'));
      }
    });
  }

  edit(record: ApiRecord): void {
    const id = String(record['id'] ?? '');
    if (!id) {
      this.snack.open('El servidor devolvió un registro sin identificador.', 'Cerrar', { duration: 4500 });
      return;
    }
    this.editingId.set(id);
    for (const field of this.config.fields) {
      if (field.kind === 'password') {
        this.form.controls[field.key]?.setValidators(field.min ? [Validators.minLength(field.min)] : []);
        this.form.controls[field.key]?.updateValueAndValidity({ emitEvent: false });
      }
      const value = record[field.key];
      const fieldValue = field.kind === 'date' && typeof value === 'string'
        ? value.slice(0, 10)
        : field.kind === 'datetime-local' && typeof value === 'string'
          ? new Date(value).toISOString().slice(0, 16)
          : typeof value === 'boolean'
            ? String(value)
            : Array.isArray(value)
              ? value.join(', ')
            : value;
      this.form.controls[field.key]?.setValue(typeof fieldValue === 'string' || typeof fieldValue === 'number' ? fieldValue : '');
    }
    if (this.resourceKey() === 'inmuebles') this.updateTypeValidators();
    this.form.markAsPristine();
  }

  resetForm(): void {
    this.editingId.set(null);
    this.form.reset();
    if (this.resourceKey() === 'inmuebles') {
      this.updatePriceValidators();
      this.updateTypeValidators();
    }
    for (const field of this.config.fields) {
      if (field.kind === 'password') {
        this.form.controls[field.key]?.setValidators([
          ...(field.required ? [Validators.required] : []),
          ...(field.min ? [Validators.minLength(field.min)] : [])
        ]);
        this.form.controls[field.key]?.updateValueAndValidity({ emitEvent: false });
      }
    }
  }

  startAction(kind: 'payment' | 'guarantee', record: ApiRecord): void {
    this.actionKind.set(kind);
    this.actionRecord.set(record);
    this.guaranteeMovements.set([]);
    this.actionForm.reset({
      value: 0,
      paymentMethod: 'transferencia',
      paymentDate: new Date().toISOString().slice(0, 10),
      receipt: '',
      note: '',
      guaranteeType: 'devolucion',
      justification: '',
      movementDate: new Date().toISOString().slice(0, 10)
    });
  }

  closeAction(): void {
    this.actionKind.set(null);
    this.actionRecord.set(null);
    this.guaranteeMovements.set([]);
  }

  manageImages(record: ApiRecord): void {
    if (typeof record['id'] !== 'string') {
      this.imageError.set('El inmueble no tiene un identificador válido.');
      return;
    }
    this.imageProperty.set(record);
    this.selectedImage.set(null);
    this.imageError.set('');
  }

  selectImage(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;
    this.selectedImage.set(file);
    this.imageError.set('');
  }

  uploadPropertyImage(): void {
    const property = this.imageProperty();
    const file = this.selectedImage();
    const id = property?.['id'];
    if (!file || typeof id !== 'string') {
      this.imageError.set('Selecciona una imagen JPG, PNG o WebP.');
      return;
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      this.imageError.set('El archivo debe ser JPG, PNG o WebP y no superar 5 MB.');
      return;
    }
    this.loading.set(true);
    this.uploads.upload(file).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (uploaded) => {
        this.api.create<ApiRecord>(`inmuebles/${id}/imagenes`, { url: uploaded.url, principal: this.imageIsPrimary() })
          .pipe(takeUntilDestroyed(this.destroyRef))
          .subscribe({
            next: (updatedProperty) => {
              this.imageError.set('');
              this.selectedImage.set(null);
              this.loading.set(false);
              this.load();
              this.imageProperty.set(updatedProperty);
            },
            error: (error: unknown) => {
              this.loading.set(false);
              this.imageError.set(this.apiError(error, 'La imagen se cargó, pero no se pudo asociar al inmueble.'));
            }
          });
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.imageError.set(this.apiError(error, 'No se pudo cargar la imagen.'));
      }
    });
  }

  removePropertyImage(image: ApiRecord): void {
    const id = this.imageProperty()?.['id'];
    const url = image['url'];
    if (typeof id !== 'string' || typeof url !== 'string') return;
    const filename = url.split('/').pop();
    if (!filename) return;
    this.api.delete(`inmuebles/${id}/imagenes`, filename).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.imageProperty.update((current) => current ? {
          ...current,
          imagenes: this.propertyImages(current).filter((entry) => entry['url'] !== url)
        } : null);
        this.load();
      },
      error: (error: unknown) => this.imageError.set(this.apiError(error, 'No se pudo retirar la imagen de la galería.'))
    });
  }

  propertyImages(record: ApiRecord): ApiRecord[] {
    const images = record['imagenes'];
    return Array.isArray(images)
      ? images.filter((image): image is ApiRecord => typeof image === 'object' && image !== null)
      : [];
  }

  imageSrc(image: ApiRecord): string {
    return typeof image['url'] === 'string' ? this.uploads.imageUrl(image['url']) : '';
  }

  submitAction(): void {
    const kind = this.actionKind();
    const record = this.actionRecord();
    const id = record?.['id'];
    if (!kind || typeof id !== 'string' || this.actionForm.invalid) {
      this.actionForm.markAllAsTouched();
      return;
    }
    const value = this.actionForm.getRawValue();
    const path = kind === 'payment' ? `${this.config.endpoint}/${id}/abonos` : `${this.config.endpoint}/${id}/movimientos`;
    const payload = kind === 'payment'
      ? { valor: value.value, metodoPago: value.paymentMethod, fechaPago: value.paymentDate, comprobante: value.receipt || undefined, observaciones: value.note || undefined }
      : { tipo: value.guaranteeType, valor: value.value, justificacion: value.justification, fecha: value.movementDate };
    this.loading.set(true);
    this.api.create<ApiRecord>(path, payload).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.snack.open(kind === 'payment' ? 'Abono registrado correctamente.' : 'Movimiento de garantía registrado.', 'Cerrar', { duration: 3000 });
        this.closeAction();
        this.load();
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(this.apiError(error, 'No se pudo registrar la operación. Verifica el saldo y los datos.'));
      }
    });
  }

  loadGuaranteeHistory(record: ApiRecord): void {
    const id = record['id'];
    if (typeof id !== 'string') return;
    this.api.list<ApiRecord>(`${this.config.endpoint}/${id}/movimientos`).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (movements) => {
        this.guaranteeMovements.set(movements);
        this.actionKind.set('guarantee');
        this.actionRecord.set(record);
      },
      error: (error: unknown) => this.error.set(this.apiError(error, 'No se pudo consultar el historial de la garantía.'))
    });
  }

  supportsEdit(): boolean {
    return this.canWrite() && this.resourceKey() !== 'pagos' && this.resourceKey() !== 'garantias';
  }

  canWrite(): boolean {
    if (this.auth.role() === 'ADMIN') return true;
    return this.auth.role() === 'AGENT' &&
      ['inmuebles', 'arrendatarios', 'contratos', 'visitas'].includes(this.resourceKey());
  }

  canManagePayments(): boolean {
    return this.auth.role() === 'ADMIN';
  }

  canRegisterPayment(record: ApiRecord): boolean {
    return record['estado'] !== 'pagado' && record['estado'] !== 'anulado';
  }

  submit(): void {
    if (this.form.invalid || this.loading()) {
      this.form.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const id = this.editingId();
    const payload: ApiRecord = { ...this.form.getRawValue() };
    if (this.resourceKey() === 'inmuebles') {
      const modality = String(payload['modalidad']);
      if (modality === 'venta') delete payload['precioAlquiler'];
      if (modality === 'alquiler') delete payload['precioVenta'];
      const propertyType = String(payload['tipo']);
      for (const field of ['piscina', 'jardin', 'tieneBodega', 'tieneAcondicionamiento']) {
        payload[field] = payload[field] === 'true';
      }
      if (typeof payload['caracteristicas'] === 'string') {
        payload['caracteristicas'] = payload['caracteristicas'].split(',').map((item) => item.trim()).filter(Boolean);
      }
      if (propertyType === 'villa') {
        delete payload['tieneBodega'];
        delete payload['tieneAcondicionamiento'];
        delete payload['alturaLocalMetros'];
      } else if (propertyType === 'local-comercial') {
        delete payload['piscina'];
        delete payload['jardin'];
        delete payload['estacionamientos'];
      } else {
        delete payload['piscina'];
        delete payload['jardin'];
        delete payload['estacionamientos'];
        delete payload['tieneBodega'];
        delete payload['tieneAcondicionamiento'];
        delete payload['alturaLocalMetros'];
      }
    }
    if (this.resourceKey() === 'arrendatarios' && typeof payload['referencias'] === 'string') {
      payload['referencias'] = payload['referencias'].split(',').map((item) => item.trim()).filter(Boolean);
    }
    if (this.resourceKey() === 'oficinas') payload['custodiaLlaves'] = payload['custodiaLlaves'] === 'true';
    if (this.resourceKey() === 'usuarios') {
      payload['activo'] = payload['activo'] === 'true';
      if (id && !payload['password']) delete payload['password'];
    }
    if (this.resourceKey() === 'visitas' && typeof payload['fechaHora'] === 'string') {
      payload['fechaHora'] = new Date(payload['fechaHora']).toISOString();
    }
    const request = id
      ? this.api.update<ApiRecord>(this.config.endpoint, id, payload)
      : this.api.create<ApiRecord>(this.config.endpoint, payload);
    request.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.snack.open(`${this.config.singular} ${id ? 'actualizado' : 'registrado'} correctamente.`, 'Cerrar', { duration: 3000 });
        this.resetForm();
        this.load();
      },
      error: (error: unknown) => {
        this.loading.set(false);
        this.error.set(this.apiError(error, `No se pudo guardar el ${this.config.singular}. Revisa los datos y las reglas de negocio.`));
      }
    });
  }

  remove(record: ApiRecord): void {
    const id = String(record['id'] ?? '');
    if (!id) {
      this.snack.open('El servidor devolvió un registro sin identificador.', 'Cerrar', { duration: 4500 });
      return;
    }
    this.dialog.open(ConfirmDialogComponent, {
      data: { title: `Eliminar ${this.config.singular}`, message: 'Esta acción no se puede deshacer.', confirmLabel: 'Eliminar' }
    }).afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe((confirmed: boolean | undefined) => {
      if (!confirmed) return;
      this.loading.set(true);
      this.api.delete(this.config.endpoint, id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: () => {
          this.snack.open(`${this.config.singular} eliminado correctamente.`, 'Cerrar', { duration: 3000 });
          this.load();
        },
        error: (error: unknown) => {
          this.loading.set(false);
          this.error.set(this.apiError(error, `No se pudo eliminar el ${this.config.singular}; puede tener registros asociados.`));
        }
      });
    });
  }

  onPage(event: PageEvent): void {
    this.pageIndex.set(event.pageIndex);
    this.pageSize.set(event.pageSize);
    this.load();
  }

  formatValue(record: ApiRecord, key: string): string {
    const value = record[key];
    if (typeof value === 'boolean') return value ? 'Sí' : 'No';
    const numericValue = typeof value === 'number' ? value : typeof value === 'string' && value.trim() ? Number(value) : NaN;
    if (Number.isFinite(numericValue) && ['canonMensual', 'garantia', 'valorRecibido', 'valorDescontado', 'valorDevuelto', 'saldoPorDevolver', 'valorMensual', 'valorPagado', 'saldoPendiente', 'precioVenta', 'precioAlquiler'].includes(key)) {
      return new Intl.NumberFormat('es-EC', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }).format(numericValue);
    }
    if (typeof value === 'string') return value;
    return value === null || value === undefined ? '—' : String(value);
  }

  fieldLabel(key: string): string {
    return this.config.fields.find((field) => field.key === key)?.label ?? key;
  }

  isFieldVisible(key: string): boolean {
    if (this.resourceKey() !== 'inmuebles') return true;
    const modality = String(this.form.controls['modalidad']?.value ?? '');
    const type = String(this.form.controls['tipo']?.value ?? '');
    if (key === 'precioVenta') return modality.includes('venta');
    if (key === 'precioAlquiler') return modality.includes('alquiler');
    if (['piscina', 'jardin', 'estacionamientos'].includes(key)) return type === 'villa';
    if (['tieneBodega', 'tieneAcondicionamiento', 'alturaLocalMetros'].includes(key)) return type === 'local-comercial';
    return true;
  }

  private updatePriceValidators(): void {
    const modality = String(this.form.controls['modalidad']?.value ?? '');
    for (const [field, required] of [
      ['precioVenta', modality.includes('venta')],
      ['precioAlquiler', modality.includes('alquiler')]
    ] as const) {
      const control = this.form.controls[field];
      control.setValidators(required ? [Validators.required, Validators.min(0.01)] : []);
      if (!required) control.setValue(0);
      control.updateValueAndValidity({ emitEvent: false });
    }
  }

  private updateTypeValidators(): void {
    const type = String(this.form.controls['tipo']?.value ?? '');
    const requirements: Record<string, boolean> = {
      piscina: type === 'villa',
      jardin: type === 'villa',
      estacionamientos: type === 'villa',
      tieneBodega: type === 'local-comercial',
      tieneAcondicionamiento: type === 'local-comercial',
      alturaLocalMetros: type === 'local-comercial'
    };
    for (const [field, required] of Object.entries(requirements)) {
      const control = this.form.controls[field];
      control.setValidators(required ? [Validators.required, ...(field === 'alturaLocalMetros' || field === 'estacionamientos' ? [Validators.min(0)] : [])] : []);
      if (!required) control.setValue(field === 'piscina' || field === 'jardin' || field === 'tieneBodega' || field === 'tieneAcondicionamiento' ? 'false' : 0);
      control.updateValueAndValidity({ emitEvent: false });
    }
  }

  private loadRelationOptions(): void {
    const relations = [...new Set(this.config.fields.map((field) => field.relation).filter((value): value is string => Boolean(value)))];
    for (const relation of relations) {
      this.api.list<ApiRecord>(relation, { page: 1, limit: 100 }).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
        next: (records) => {
          const options = records.map((record) => ({ value: String(record['id']), label: this.relationLabel(relation, record) }));
          for (const field of this.config.fields.filter((item) => item.relation === relation)) field.options = options;
          this.configView.set({ ...this.config, fields: [...this.config.fields] });
        },
        error: (error: unknown) => this.error.set(this.apiError(error, `No se pudieron cargar las opciones de ${relation}.`))
      });
    }
  }

  private relationLabel(relation: string, record: ApiRecord): string {
    if (relation === 'inmuebles') return `${record['referencia'] ?? 'Inmueble'} · ${record['ciudad'] ?? ''}`;
    if (relation === 'propietarios' || relation === 'arrendatarios') {
      return `${record['nombres'] ?? ''} ${record['apellidos'] ?? ''} · ${record['identificacion'] ?? ''}`.trim();
    }
    if (relation === 'contratos') return `${record['codigo'] ?? 'Contrato'} · ${record['estado'] ?? ''}`;
    if (relation === 'oficinas') return `${record['nombre'] ?? 'Oficina'} · ${record['ciudad'] ?? ''}`;
    return String(record['id'] ?? '');
  }

  private apiError(error: unknown, fallback: string): string {
    if (typeof error === 'object' && error !== null && 'error' in error) {
      const body = error.error;
      if (typeof body === 'object' && body !== null && 'message' in body) {
        const message = body.message;
        if (typeof message === 'string') return message;
        if (Array.isArray(message)) return message.filter((item): item is string => typeof item === 'string').join(' ');
      }
    }
    if (error instanceof Error && error.message) return error.message;
    return fallback;
  }

  isStatusColumn(key: string): boolean {
    return key === 'estado';
  }

  statusClass(record: ApiRecord): string {
    const state = String(record['estado'] ?? 'desconocido')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9-]/g, '-')
      .toLowerCase();
    return `status-${state}`;
  }
}
