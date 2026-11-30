import { Component, inject, signal } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
import { ReactiveFormsModule, Validators, NonNullableFormBuilder } from '@angular/forms';
import { Inmueble, Oficina, Propietario, TipoInmueble } from '../../core/models';
import { InmueblesService } from '../../core/services/inmuebles.service';
import { OficinasService } from '../../core/services/oficinas.service';
import { PropietariosService } from '../../core/services/propietarios.service';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, TitleCasePipe],
  templateUrl: './mantenimiento.component.html',
  styleUrl: './mantenimiento.component.css',
})
export class MantenimientoComponent {
  readonly inmuebles = inject(InmueblesService);
  readonly propietarios = inject(PropietariosService);
  readonly oficinas = inject(OficinasService);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly tab = signal<'inmuebles' | 'propietarios' | 'oficinas'>('inmuebles');
  readonly editingId = signal<string | null>(null);
  readonly ownerEditingId = signal<string | null>(null);
  readonly officeEditingId = signal<string | null>(null);
  readonly message = signal('');
  readonly isError = signal(false);
  readonly propertyForm = this.fb.group({
    referencia: ['', Validators.required],
    tipo: 'casa' as TipoInmueble,
    modalidad: 'venta' as Inmueble['modalidad'],
    direccion: ['', Validators.required],
    ciudad: ['', Validators.required],
    canton: [''],
    zona: [''],
    superficie: [0, [Validators.required, Validators.min(0.01)]],
    habitaciones: [0, [Validators.required, Validators.min(0)]],
    banos: [0, [Validators.required, Validators.min(0)]],
    precioVenta: [0, Validators.min(0)],
    precioAlquiler: [0, Validators.min(0)],
    estado: 'disponible' as Inmueble['estado'],
    propietarioId: ['', Validators.required],
    oficinaId: ['', Validators.required],
    piscina: false,
    jardin: false,
    estacionamientos: [0, Validators.min(0)],
    tieneBodega: false,
    tieneAcondicionamiento: false,
    alturaLocalMetros: [0, Validators.min(0)],
  });
  readonly ownerForm = this.fb.group({
    nombres: ['', Validators.required],
    apellidos: ['', Validators.required],
    identificacion: ['', Validators.required],
    telefono: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    direccion: ['', Validators.required],
  });
  readonly officeForm = this.fb.group({
    nombre: ['', Validators.required],
    ciudad: ['', Validators.required],
    direccion: ['', Validators.required],
    telefono: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    custodiaLlaves: false,
  });

  saveProperty(): void {
    const value = this.propertyForm.getRawValue();
    if (!this.validConditionalFields() || this.propertyForm.invalid) {
      this.propertyForm.markAllAsTouched();
      return;
    }
    const common = {
      ...value,
      id: this.editingId() ?? crypto.randomUUID(),
      provincia: value.ciudad,
      caracteristicas: [],
      imagenes: [],
      precioVenta: value.modalidad.includes('venta') ? value.precioVenta : undefined,
      precioAlquiler: value.modalidad.includes('alquiler') ? value.precioAlquiler : undefined,
    };
    const item =
      value.tipo === 'villa'
        ? { ...common, tipo: 'villa' as const }
        : value.tipo === 'local-comercial'
          ? { ...common, tipo: 'local-comercial' as const }
          : { ...common, tipo: value.tipo };
    try {
      this.editingId()
        ? this.inmuebles.actualizar(this.editingId()!, item)
        : this.inmuebles.crear(item as Inmueble);
      this.notify('Inmueble guardado.');
      this.resetProperty();
    } catch (error) {
      this.fail(error);
    }
  }
  private validConditionalFields(): boolean {
    const value = this.propertyForm.getRawValue();
    const venta = value.modalidad.includes('venta');
    const alquiler = value.modalidad.includes('alquiler');
    this.propertyForm.controls.precioVenta.setErrors(
      venta && value.precioVenta <= 0 ? { required: true } : null,
    );
    this.propertyForm.controls.precioAlquiler.setErrors(
      alquiler && value.precioAlquiler <= 0 ? { required: true } : null,
    );
    return (!venta || value.precioVenta > 0) && (!alquiler || value.precioAlquiler > 0);
  }
  editProperty(item: Inmueble): void {
    this.editingId.set(item.id);
    this.propertyForm.patchValue(item);
  }
  resetProperty(): void {
    this.editingId.set(null);
    this.propertyForm.reset({
      referencia: '',
      tipo: 'casa',
      modalidad: 'venta',
      direccion: '',
      ciudad: '',
      canton: '',
      zona: '',
      superficie: 0,
      habitaciones: 0,
      banos: 0,
      precioVenta: 0,
      precioAlquiler: 0,
      estado: 'disponible',
      propietarioId: this.propietarios.propietarios()[0]?.id ?? '',
      oficinaId: this.oficinas.oficinas()[0]?.id ?? '',
      piscina: false,
      jardin: false,
      estacionamientos: 0,
      tieneBodega: false,
      tieneAcondicionamiento: false,
      alturaLocalMetros: 0,
    });
  }
  deleteProperty(item: Inmueble): void {
    if (window.confirm(`¿Eliminar ${item.referencia}?`)) {
      try {
        this.inmuebles.eliminar(item.id);
        this.notify('Inmueble eliminado.');
      } catch (error) {
        this.fail(error);
      }
    }
  }
  saveOwner(): void {
    if (this.ownerForm.invalid) {
      this.ownerForm.markAllAsTouched();
      return;
    }
    try {
      const item = {
        ...this.ownerForm.getRawValue(),
        id: this.ownerEditingId() ?? crypto.randomUUID(),
      };
      this.ownerEditingId()
        ? this.propietarios.actualizar(this.ownerEditingId()!, item)
        : this.propietarios.crear(item);
      this.notify('Propietario guardado.');
      this.ownerEditingId.set(null);
      this.ownerForm.reset();
    } catch (error) {
      this.fail(error);
    }
  }
  editOwner(item: Propietario): void {
    this.ownerEditingId.set(item.id);
    this.ownerForm.patchValue(item);
  }
  deleteOwner(item: Propietario): void {
    if (window.confirm(`¿Eliminar a ${item.nombres}?`)) {
      try {
        this.propietarios.eliminar(item.id);
        this.notify('Propietario eliminado.');
      } catch (error) {
        this.fail(error);
      }
    }
  }
  saveOffice(): void {
    if (this.officeForm.invalid) {
      this.officeForm.markAllAsTouched();
      return;
    }
    try {
      const item = {
        ...this.officeForm.getRawValue(),
        id: this.officeEditingId() ?? crypto.randomUUID(),
      };
      this.officeEditingId()
        ? this.oficinas.actualizar(this.officeEditingId()!, item)
        : this.oficinas.crear(item);
      this.notify('Oficina guardada.');
      this.officeEditingId.set(null);
      this.officeForm.reset();
    } catch (error) {
      this.fail(error);
    }
  }
  editOffice(item: Oficina): void {
    this.officeEditingId.set(item.id);
    this.officeForm.patchValue(item);
  }
  deleteOffice(item: Oficina): void {
    if (window.confirm(`¿Eliminar ${item.nombre}?`)) {
      try {
        this.oficinas.eliminar(item.id);
        this.notify('Oficina eliminada.');
      } catch (error) {
        this.fail(error);
      }
    }
  }
  price(item: Inmueble): string {
    return item.modalidad === 'alquiler' ? `$${item.precioAlquiler}` : `$${item.precioVenta}`;
  }
  private notify(text: string): void {
    this.message.set(text);
    this.isError.set(false);
  }
  private fail(error: unknown): void {
    this.message.set(error instanceof Error ? error.message : 'No se pudo completar la operación.');
    this.isError.set(true);
  }
}
