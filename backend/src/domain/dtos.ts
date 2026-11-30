import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsBoolean, IsDateString, IsEmail, IsIn, IsInt, IsNumber, IsObject, IsOptional, IsString, IsUUID, Min, MinLength, Max } from 'class-validator';

export class InmuebleDto {
  @IsString() referencia: string;
  @IsIn(['casa', 'departamento', 'villa', 'terreno', 'local-comercial', 'oficina']) tipo: string;
  @IsIn(['venta', 'alquiler', 'venta-alquiler']) modalidad: string;
  @IsString() titulo: string;
  @IsString() descripcion: string;
  @IsString() direccion: string;
  @IsString() ciudad: string;
  @IsOptional() @IsString() canton?: string;
  @IsOptional() @IsString() zona?: string;
  @IsString() provincia: string;
  @Type(() => Number) @IsNumber() @Min(0) superficie: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) habitaciones?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) banos?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) precioVenta?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) precioAlquiler?: number;
  @IsOptional() @IsIn(['disponible', 'reservado', 'alquilado', 'vendido', 'mantenimiento']) estado?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) caracteristicas?: string[];
  @IsOptional() @IsBoolean() piscina?: boolean;
  @IsOptional() @IsBoolean() jardin?: boolean;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) estacionamientos?: number;
  @IsOptional() @IsBoolean() tieneBodega?: boolean;
  @IsOptional() @IsBoolean() tieneAcondicionamiento?: boolean;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) alturaLocalMetros?: number;
  @IsUUID() propietarioId: string;
  @IsUUID() oficinaId: string;
  @IsOptional() @IsArray() imagenes?: Array<{ url: string; principal?: boolean }>;
}
export class ActualizarInmuebleDto extends PartialType(InmuebleDto) {}
export class ImagenInmuebleDto {
  @IsString() @MinLength(1) url: string;
  @IsOptional() @IsBoolean() principal?: boolean;
}

export class PersonaDto {
  @IsString() identificacion: string;
  @IsString() nombres: string;
  @IsString() apellidos: string;
  @IsString() telefono: string;
  @IsEmail() email: string;
  @IsString() direccion: string;
}
export class PropietarioDto extends PersonaDto {
  @IsOptional() @IsBoolean() activo?: boolean;
}
export class ActualizarPropietarioDto extends PartialType(PropietarioDto) {}
export class ArrendatarioDto extends PersonaDto {
  @IsOptional() @IsString() ocupacion?: string;
  @IsOptional() @IsArray() referencias?: unknown[];
  @IsOptional() @IsIn(['activo', 'inactivo']) estado?: string;
}
export class ActualizarArrendatarioDto extends PartialType(ArrendatarioDto) {}
export class OficinaDto {
  @IsString() nombre: string;
  @IsString() ciudad: string;
  @IsString() direccion: string;
  @IsString() telefono: string;
  @IsEmail() email: string;
  @IsOptional() @IsBoolean() custodiaLlaves?: boolean;
  @IsOptional() @IsBoolean() activa?: boolean;
}
export class ActualizarOficinaDto extends PartialType(OficinaDto) {}
export class ContratoDto {
  @IsOptional() @IsString() codigo?: string;
  @IsUUID() inmuebleId: string;
  @IsOptional() @IsUUID() propietarioId?: string;
  @IsUUID() arrendatarioId: string;
  @IsOptional() @IsUUID() oficinaId?: string;
  @IsDateString() fechaInicio: string;
  @IsDateString() fechaFin: string;
  @Type(() => Number) @IsNumber() @Min(0.01) canonMensual: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) garantia?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(31) diaVencimiento?: number;
  @IsOptional() @IsString() condiciones?: string;
  @IsOptional() @IsString() observaciones?: string;
  @IsOptional() @IsIn(['pendiente', 'activo', 'finalizado', 'cancelado']) estado?: string;
}
export class ActualizarContratoDto extends PartialType(ContratoDto) {}
export class PagoDto {
  @IsOptional() @IsString() codigo?: string;
  @IsUUID() contratoId: string;
  @IsDateString() periodo: string;
  @IsDateString() fechaVencimiento: string;
  @IsOptional() @IsString() observaciones?: string;
}
export class AbonoDto {
  @Type(() => Number) @IsNumber() @Min(0.01) valor: number;
  @IsOptional() @IsIn(['efectivo', 'transferencia', 'tarjeta', 'deposito', 'otro']) metodoPago?: string;
  @IsOptional() @IsDateString() fechaPago?: string;
  @IsOptional() @IsString() comprobante?: string;
  @IsOptional() @IsString() observaciones?: string;
}
export class GarantiaDto {
  @IsUUID() contratoId: string;
  @Type(() => Number) @IsNumber() @Min(0) valorRecibido: number;
  @IsOptional() @IsString() observaciones?: string;
}
export class MovimientoGarantiaDto {
  @IsIn(['descuento', 'devolucion']) tipo: string;
  @Type(() => Number) @IsNumber() @Min(0.01) valor: number;
  @IsString() @MinLength(5) justificacion: string;
  @IsOptional() @IsDateString() fecha?: string;
}
export class VisitaDto {
  @IsUUID() inmuebleId: string;
  @IsUUID() arrendatarioId: string;
  @IsDateString() fechaHora: string;
  @IsOptional() @IsIn(['programada', 'realizada', 'cancelada']) estado?: string;
  @IsOptional() @IsString() observaciones?: string;
}
export class ActualizarVisitaDto extends PartialType(VisitaDto) {}
export class UsuarioDto {
  @IsString() nombres: string;
  @IsString() apellidos: string;
  @IsEmail() email: string;
  @IsString() @MinLength(8) password: string;
  @IsIn(['admin', 'agente', 'arrendatario']) rol: string;
  @IsOptional() @IsUUID() arrendatarioId?: string;
  @IsOptional() @IsBoolean() activo?: boolean;
}
export class ActualizarUsuarioDto extends PartialType(UsuarioDto) {}
