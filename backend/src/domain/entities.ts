import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

export abstract class Timestamped {
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' }) createdAt: Date;
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' }) updatedAt: Date;
}

@Entity('inmuebles')
export class Inmueble extends Timestamped {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ unique: true }) referencia: string;
  @Column() tipo: string;
  @Column() modalidad: string;
  @Column() titulo: string;
  @Column({ type: 'text' }) descripcion: string;
  @Column() direccion: string;
  @Column() ciudad: string;
  @Column({ type: 'varchar', length: 100, nullable: true }) canton: string | null;
  @Column({ type: 'varchar', length: 120, nullable: true }) zona: string | null;
  @Column() provincia: string;
  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 }) superficie: string;
  @Column({ type: 'int', default: 0 }) habitaciones: number;
  @Column({ type: 'int', default: 0 }) banos: number;
  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true, name: 'precio_venta' }) precioVenta: string | null;
  @Column({ type: 'numeric', precision: 12, scale: 2, nullable: true, name: 'precio_alquiler' }) precioAlquiler: string | null;
  @Column({ default: 'disponible' }) estado: string;
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" }) caracteristicas: string[];
  @Column({ default: false }) piscina: boolean;
  @Column({ default: false }) jardin: boolean;
  @Column({ type: 'int', default: 0 }) estacionamientos: number;
  @Column({ default: false, name: 'tiene_bodega' }) tieneBodega: boolean;
  @Column({ default: false, name: 'tiene_acondicionamiento' }) tieneAcondicionamiento: boolean;
  @Column({ type: 'numeric', precision: 6, scale: 2, nullable: true, name: 'altura_local_metros' }) alturaLocalMetros: string | null;
  @Column({ type: 'uuid', name: 'propietario_id' }) propietarioId: string;
  @Column({ type: 'uuid', name: 'oficina_id' }) oficinaId: string;
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" }) imagenes: Array<{ url: string; principal?: boolean }>;
}

@Entity('propietarios')
export class Propietario extends Timestamped {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ unique: true }) identificacion: string;
  @Column() nombres: string;
  @Column() apellidos: string;
  @Column() telefono: string;
  @Column({ unique: true }) email: string;
  @Column() direccion: string;
  @Column({ default: true }) activo: boolean;
}

@Entity('oficinas')
export class Oficina extends Timestamped {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ unique: true }) nombre: string;
  @Column() ciudad: string;
  @Column() direccion: string;
  @Column() telefono: string;
  @Column({ unique: true }) email: string;
  @Column({ type: 'boolean', name: 'custodia_llaves', default: false }) custodiaLlaves: boolean;
  @Column({ default: true }) activa: boolean;
}

@Entity('arrendatarios')
export class Arrendatario extends Timestamped {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ unique: true }) identificacion: string;
  @Column() nombres: string;
  @Column() apellidos: string;
  @Column() telefono: string;
  @Column({ unique: true }) email: string;
  @Column() direccion: string;
  @Column({ type: 'varchar', length: 140, nullable: true }) ocupacion: string | null;
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" }) referencias: unknown[];
  @Column({ default: 'activo' }) estado: string;
}

@Entity('contratos')
export class Contrato extends Timestamped {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ unique: true }) codigo: string;
  @Column({ type: 'uuid', name: 'inmueble_id' }) inmuebleId: string;
  @Column({ type: 'uuid', name: 'propietario_id' }) propietarioId: string;
  @Column({ type: 'uuid', name: 'arrendatario_id' }) arrendatarioId: string;
  @Column({ type: 'uuid', name: 'oficina_id' }) oficinaId: string;
  @Column({ type: 'date', name: 'fecha_inicio' }) fechaInicio: string;
  @Column({ type: 'date', name: 'fecha_fin' }) fechaFin: string;
  @Column({ type: 'numeric', precision: 12, scale: 2, name: 'canon_mensual' }) canonMensual: string;
  @Column({ type: 'numeric', precision: 12, scale: 2, default: 0 }) garantia: string;
  @Column({ type: 'smallint', name: 'dia_vencimiento', default: 5 }) diaVencimiento: number;
  @Column({ type: 'text', default: '' }) condiciones: string;
  @Column({ type: 'text', nullable: true }) observaciones: string | null;
  @Column({ default: 'pendiente' }) estado: string;
}

@Entity('pagos')
export class Pago extends Timestamped {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ unique: true }) codigo: string;
  @Column({ type: 'uuid', name: 'contrato_id' }) contratoId: string;
  @Column({ type: 'date' }) periodo: string;
  @Column({ type: 'date', name: 'fecha_vencimiento' }) fechaVencimiento: string;
  @Column({ type: 'date', nullable: true, name: 'fecha_pago' }) fechaPago: string | null;
  @Column({ type: 'numeric', precision: 12, scale: 2, name: 'valor_mensual' }) valorMensual: string;
  @Column({ type: 'numeric', precision: 12, scale: 2, name: 'valor_pagado', default: 0 }) valorPagado: string;
  @Column({ type: 'numeric', precision: 12, scale: 2, name: 'saldo_pendiente' }) saldoPendiente: string;
  @Column({ type: 'varchar', length: 40, nullable: true, name: 'metodo_pago' }) metodoPago: string | null;
  @Column({ type: 'varchar', length: 240, nullable: true }) comprobante: string | null;
  @Column({ type: 'text', nullable: true }) observaciones: string | null;
  @Column({ default: 'pendiente' }) estado: string;
}

@Entity('abonos')
export class Abono extends Timestamped {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid', name: 'pago_id' }) pagoId: string;
  @Column({ type: 'numeric', precision: 12, scale: 2 }) valor: string;
  @Column({ type: 'date', name: 'fecha_pago' }) fechaPago: string;
  @Column({ type: 'varchar', length: 40, nullable: true, name: 'metodo_pago' }) metodoPago: string | null;
  @Column({ type: 'varchar', length: 240, nullable: true }) comprobante: string | null;
  @Column({ type: 'text', nullable: true }) observaciones: string | null;
}

@Entity('garantias')
export class Garantia extends Timestamped {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid', name: 'contrato_id', unique: true }) contratoId: string;
  @Column({ type: 'numeric', precision: 12, scale: 2, name: 'valor_recibido' }) valorRecibido: string;
  @Column({ type: 'numeric', precision: 12, scale: 2, name: 'valor_descontado', default: 0 }) valorDescontado: string;
  @Column({ type: 'numeric', precision: 12, scale: 2, name: 'valor_devuelto', default: 0 }) valorDevuelto: string;
  @Column({ type: 'numeric', precision: 12, scale: 2, name: 'saldo_por_devolver' }) saldoPorDevolver: string;
  @Column({ type: 'text', nullable: true }) observaciones: string | null;
}

@Entity('movimientos_garantia')
export class MovimientoGarantia extends Timestamped {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid', name: 'garantia_id' }) garantiaId: string;
  @Column() tipo: string;
  @Column({ type: 'numeric', precision: 12, scale: 2 }) valor: string;
  @Column({ type: 'text' }) justificacion: string;
  @Column({ type: 'date' }) fecha: string;
}

@Entity('visitas')
export class Visita extends Timestamped {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column({ type: 'uuid', name: 'inmueble_id' }) inmuebleId: string;
  @Column({ type: 'uuid', name: 'arrendatario_id' }) arrendatarioId: string;
  @Column({ type: 'timestamptz', name: 'fecha_hora' }) fechaHora: Date;
  @Column({ default: 'programada' }) estado: string;
  @Column({ type: 'text', nullable: true }) observaciones: string | null;
}

@Entity('usuarios')
export class Usuario extends Timestamped {
  @PrimaryGeneratedColumn('uuid') id: string;
  @Column() nombres: string;
  @Column() apellidos: string;
  @Column({ unique: true }) email: string;
  @Column({ select: false, name: 'password_hash' }) passwordHash: string;
  @Column() rol: string;
  @Column({ type: 'uuid', nullable: true, name: 'arrendatario_id' }) arrendatarioId: string | null;
  @Column({ default: true }) activo: boolean;
}

export const entities = [
  Inmueble, Propietario, Oficina, Arrendatario, Contrato, Pago, Abono, Garantia,
  MovimientoGarantia, Visita, Usuario,
];
