export type EstadoVisita = 'programada' | 'realizada' | 'cancelada';

export interface Visita {
  id: string;
  inmuebleId: string;
  clienteId: string;
  fechaHora: string;
  estado: EstadoVisita;
  observaciones?: string;
}
