import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { TitleCasePipe } from '@angular/common';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { InmueblesService } from '../../core/services/inmuebles.service';
import { ClientesService } from '../../core/services/clientes.service';
import { VisitasService } from '../../core/services/visitas.service';
import { Visita } from '../../core/models';

@Component({
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe, TitleCasePipe],
  templateUrl: './visitas.component.html',
  styleUrl: './visitas.component.css',
})
export class VisitasComponent {
  readonly visits = inject(VisitasService);
  readonly properties = inject(InmueblesService);
  readonly clients = inject(ClientesService);
  private readonly fb = inject(NonNullableFormBuilder);
  readonly editingId = signal<string | null>(null);
  readonly message = signal('');
  readonly isError = signal(false);
  readonly propertyFilter = signal('');
  readonly clientFilter = signal('');
  readonly form = this.fb.group({
    inmuebleId: ['', Validators.required],
    clienteId: ['', Validators.required],
    fechaHora: ['', Validators.required],
    estado: 'programada' as Visita['estado'],
    observaciones: '',
  });
  readonly history = computed(() =>
    this.visits
      .visitas()
      .filter(
        (item) =>
          (!this.propertyFilter() || item.inmuebleId === this.propertyFilter()) &&
          (!this.clientFilter() || item.clienteId === this.clientFilter()),
      )
      .sort((a, b) => a.fechaHora.localeCompare(b.fechaHora)),
  );
  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    try {
      const value = this.form.getRawValue();
      const item = { ...value, id: this.editingId() ?? crypto.randomUUID() };
      this.editingId() ? this.visits.actualizar(this.editingId()!, item) : this.visits.crear(item);
      this.notify(this.editingId() ? 'Visita reprogramada.' : 'Visita programada.');
      this.reset();
    } catch (error) {
      this.fail(error);
    }
  }
  reschedule(item: Visita): void {
    this.editingId.set(item.id);
    this.form.patchValue(item);
  }
  cancel(item: Visita): void {
    if (window.confirm('¿Cancelar esta visita?')) {
      try {
        this.visits.actualizar(item.id, { estado: 'cancelada' });
        this.notify('Visita cancelada.');
      } catch (error) {
        this.fail(error);
      }
    }
  }
  reset(): void {
    this.editingId.set(null);
    this.form.reset({
      inmuebleId: this.properties.inmuebles()[0]?.id ?? '',
      clienteId: this.clients.clientes()[0]?.id ?? '',
      fechaHora: '',
      estado: 'programada',
      observaciones: '',
    });
  }
  propertyName(id: string): string {
    return this.properties.obtenerPorId(id)?.referencia ?? id;
  }
  clientName(id: string): string {
    const client = this.clients.obtenerPorId(id);
    return client ? `${client.nombres} ${client.apellidos}` : id;
  }
  value(event: Event): string {
    return (event.target as HTMLSelectElement).value;
  }
  private notify(value: string): void {
    this.message.set(value);
    this.isError.set(false);
  }
  private fail(error: unknown): void {
    this.message.set(error instanceof Error ? error.message : 'No se pudo completar la visita.');
    this.isError.set(true);
  }
}
