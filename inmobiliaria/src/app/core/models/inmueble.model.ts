export type TipoInmueble =
  | 'casa'
  | 'departamento'
  | 'villa'
  | 'terreno'
  | 'local-comercial'
  | 'oficina';

export type Modalidad = 'venta' | 'alquiler' | 'venta-alquiler';
export type EstadoInmueble = 'disponible' | 'reservado' | 'vendido' | 'alquilado' | 'mantenimiento';

export interface Imagen {
  id: string;
  url: string;
  alt: string;
  esPrincipal: boolean;
}

export interface InmuebleBase {
  id: string;
  referencia: string;
  tipo: TipoInmueble;
  modalidad: Modalidad;
  direccion: string;
  ciudad: string;
  canton?: string;
  zona?: string;
  provincia: string;
  superficie: number;
  habitaciones: number;
  banos: number;
  estado: EstadoInmueble;
  propietarioId: string;
  oficinaId: string;
  caracteristicas: string[];
  imagenes: Imagen[];
  precioVenta?: number;
  precioAlquiler?: number;
}

export interface Villa extends InmuebleBase {
  tipo: 'villa';
  piscina: boolean;
  jardin: boolean;
  estacionamientos: number;
}

export interface LocalComercial extends InmuebleBase {
  tipo: 'local-comercial';
  tieneBodega: boolean;
  tieneAcondicionamiento: boolean;
  alturaLocalMetros: number;
}

export interface InmuebleComun extends InmuebleBase {
  tipo: Exclude<TipoInmueble, 'villa' | 'local-comercial'>;
}

export type Inmueble = Villa | LocalComercial | InmuebleComun;
