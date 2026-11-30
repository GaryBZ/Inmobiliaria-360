export type TipoCliente = 'comprador' | 'arrendatario' | 'inversionista';

export interface Cliente {
  id: string;
  nombres: string;
  apellidos: string;
  identificacion: string;
  telefono: string;
  email: string;
  tipo: TipoCliente;
  presupuestoMaximo?: number;
}
