import { Inmueble } from './inmueble.model';
import { Oficina } from './oficina.model';
import { Propietario } from './propietario.model';
import { Visita } from './visita.model';

export type UserRole = 'ADMIN' | 'AGENT' | 'TENANT';

export interface AuthUser {
  id: string;
  email: string;
  nombres: string;
  apellidos: string;
  role: UserRole;
  arrendatarioId?: string;
}

export interface LoginResponse {
  accessToken: string;
  user: AuthUser;
}

export interface Tenant {
  id: string;
  identificacion: string;
  nombres: string;
  apellidos: string;
  telefono: string;
  correo: string;
  direccion: string;
  ocupacion: string;
  referencias: string;
  estado: 'activo' | 'inactivo';
}

export type ContractStatus = 'pendiente' | 'activo' | 'finalizado' | 'cancelado';

export interface RentalContract {
  id: string;
  codigo: string;
  inmuebleId: string;
  propietarioId: string;
  arrendatarioId: string;
  oficinaId: string;
  fechaInicio: string;
  fechaFin: string;
  canonMensual: number;
  garantia: number;
  diaVencimiento: number;
  condiciones: string;
  observaciones?: string;
  estado: ContractStatus;
}

export type PaymentStatus = 'pendiente' | 'parcial' | 'pagado' | 'vencido';

export interface RentalPayment {
  id: string;
  codigo: string;
  contratoId: string;
  periodo: string;
  fechaVencimiento: string;
  fechaPago?: string;
  valorMensual: number;
  abono: number;
  saldo: number;
  metodo?: string;
  comprobante?: string;
  observaciones?: string;
  estado: PaymentStatus;
}

export interface GuaranteeMovement {
  id: string;
  garantiaId: string;
  fecha: string;
  tipo: 'recibida' | 'descuento' | 'devolucion';
  valor: number;
  justificacion: string;
}

export interface Guarantee {
  id: string;
  contratoId: string;
  montoRecibido: number;
  descuentos: number;
  montoDevuelto: number;
  saldoPorDevolver: number;
  estado: 'retenida' | 'parcial' | 'devuelta';
  movimientos?: GuaranteeMovement[];
}

export interface ApiPage<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
}

export interface DashboardSummary {
  totalInmuebles: number;
  disponibles: number;
  alquilados: number;
  porcentajeOcupacion: number;
  contratosActivos: number;
  contratosPorVencer: number;
  ingresosMensuales: number;
  pagosPendientes: number;
  pagosVencidos: number;
  garantiasPorDevolver: number;
  ingresosUltimosSeisMeses: Array<{ mes: string; ingresos: number }>;
  inmueblesPorEstado: Array<{ estado: string; total: number }>;
  contratosPorCiudad: Array<{ ciudad: string; total: number }>;
  cobradoPendiente: Array<{ estado: string; total: number }>;
  alquileresPorOficina: Array<{ oficina: string; total: number }>;
}

export interface RentalReportFilters {
  desde?: string;
  hasta?: string;
  oficinaId?: string;
  arrendatarioId?: string;
  estado?: string;
}

export interface LegacyDataSnapshot {
  inmuebles: Inmueble[];
  propietarios: Propietario[];
  oficinas: Oficina[];
  visitas: Visita[];
}
