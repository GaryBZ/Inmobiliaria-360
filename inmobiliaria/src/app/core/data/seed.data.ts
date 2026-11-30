import { Cliente, Inmueble, Oficina, Propietario, Visita } from '../models';

const image = (id: string, city: string, principal = true) => ({
  id,
  url: `https://images.unsplash.com/photo-${principal ? '1600585154340-be6161a56a0c' : '1600607687920-4e2a09cf159d'}?auto=format&fit=crop&w=800&q=80`,
  alt: `Inmueble en ${city}`,
  esPrincipal: principal
});

const base = <T extends Inmueble['tipo']>(index: number, tipo: T, modalidad: Inmueble['modalidad'], ciudad: string, propietarioId: string, oficinaId: string) => ({
  id: `inm-${index.toString().padStart(2, '0')}`,
  referencia: `IM-${ciudad.slice(0, 3).toUpperCase()}-${index.toString().padStart(3, '0')}`,
  tipo,
  modalidad,
  direccion: `Av. Principal ${index} y Calle ${index + 2}`,
  ciudad,
  canton: ciudad,
  zona: index % 2 === 0 ? 'Norte' : 'Centro',
  provincia: ciudad === 'Machala' ? 'El Oro' : ciudad === 'Guayaquil' ? 'Guayas' : ciudad === 'Quito' ? 'Pichincha' : 'Azuay',
  superficie: 80 + index * 35,
  habitaciones: 2 + (index % 3),
  banos: 1 + (index % 2),
  estado: (index % 5 === 0 ? 'reservado' : index % 7 === 0 ? 'alquilado' : 'disponible') as Inmueble['estado'],
  propietarioId,
  oficinaId,
  caracteristicas: ['Seguridad privada', 'Cerca de servicios'],
  imagenes: [image(`img-${index}`, ciudad), image(`img-${index}-2`, ciudad, false)]
});

export const seedPropietarios: Propietario[] = [
  { id: 'prop-01', nombres: 'María', apellidos: 'Paredes Zambrano', identificacion: '0701234567', telefono: '0991112233', email: 'maria.paredes@email.com', direccion: 'Machala, El Oro' },
  { id: 'prop-02', nombres: 'Carlos', apellidos: 'Mendoza Ruiz', identificacion: '0902345678', telefono: '0982223344', email: 'carlos.mendoza@email.com', direccion: 'Guayaquil, Guayas' },
  { id: 'prop-03', nombres: 'Ana', apellidos: 'Vega Torres', identificacion: '0103456789', telefono: '0973334455', email: 'ana.vega@email.com', direccion: 'Cuenca, Azuay' },
  { id: 'prop-04', nombres: 'Jorge', apellidos: 'Cevallos León', identificacion: '1704567890', telefono: '0964445566', email: 'jorge.cevallos@email.com', direccion: 'Quito, Pichincha' },
  { id: 'prop-05', nombres: 'Lucía', apellidos: 'Mora Salazar', identificacion: '1105678901', telefono: '0955556677', email: 'lucia.mora@email.com', direccion: 'Loja, Loja' }
];

export const seedOficinas: Oficina[] = [
  { id: 'ofi-01', nombre: 'InmoGestión Machala', ciudad: 'Machala', direccion: 'Calle Rocafuerte 123', telefono: '072900100', email: 'machala@inmogestion360.ec', custodiaLlaves: true },
  { id: 'ofi-02', nombre: 'InmoGestión Guayaquil', ciudad: 'Guayaquil', direccion: 'Av.9 de Octubre 450', telefono: '042900200', email: 'guayaquil@inmogestion360.ec', custodiaLlaves: true },
  { id: 'ofi-03', nombre: 'InmoGestión Quito', ciudad: 'Quito', direccion: 'Av. República 780', telefono: '022900300', email: 'quito@inmogestion360.ec', custodiaLlaves: false }
];

export const seedClientes: Cliente[] = [
  { id: 'cli-01', nombres: 'Diego', apellidos: 'Sánchez', identificacion: '0706789012', telefono: '0996001001', email: 'diego@email.com', tipo: 'comprador', presupuestoMaximo: 150000 },
  { id: 'cli-02', nombres: 'Paola', apellidos: 'Núñez', identificacion: '0907890123', telefono: '0996001002', email: 'paola@email.com', tipo: 'arrendatario', presupuestoMaximo: 900 },
  { id: 'cli-03', nombres: 'Fernando', apellidos: 'Cárdenas', identificacion: '1718901234', telefono: '0996001003', email: 'fernando@email.com', tipo: 'inversionista', presupuestoMaximo: 300000 },
  { id: 'cli-04', nombres: 'Sofía', apellidos: 'Molina', identificacion: '0119012345', telefono: '0996001004', email: 'sofia@email.com', tipo: 'comprador', presupuestoMaximo: 120000 },
  { id: 'cli-05', nombres: 'Andrés', apellidos: 'López', identificacion: '0920123456', telefono: '0996001005', email: 'andres@email.com', tipo: 'arrendatario', presupuestoMaximo: 700 },
  { id: 'cli-06', nombres: 'Gabriela', apellidos: 'Vera', identificacion: '0721234567', telefono: '0996001006', email: 'gabriela@email.com', tipo: 'comprador', presupuestoMaximo: 200000 }
];

export const seedInmuebles: Inmueble[] = [
  { ...base(1, 'casa', 'venta', 'Machala', 'prop-01', 'ofi-01'), precioVenta: 98000 },
  { ...base(2, 'departamento', 'alquiler', 'Guayaquil', 'prop-02', 'ofi-02'), precioAlquiler: 650 },
  { ...base(3, 'villa', 'venta-alquiler', 'Cuenca', 'prop-03', 'ofi-02'), precioVenta: 220000, precioAlquiler: 1200, piscina: true, jardin: true, estacionamientos: 2 },
  { ...base(4, 'terreno', 'venta', 'Quito', 'prop-04', 'ofi-03'), precioVenta: 145000 },
  { ...base(5, 'local-comercial', 'alquiler', 'Machala', 'prop-01', 'ofi-01'), precioAlquiler: 850, tieneBodega: true, tieneAcondicionamiento: true, alturaLocalMetros: 4 },
  { ...base(6, 'oficina', 'venta', 'Loja', 'prop-05', 'ofi-03'), precioVenta: 110000 },
  { ...base(7, 'casa', 'venta-alquiler', 'Guayaquil', 'prop-02', 'ofi-02'), precioVenta: 175000, precioAlquiler: 950 },
  { ...base(8, 'departamento', 'venta', 'Quito', 'prop-04', 'ofi-03'), precioVenta: 132000 },
  { ...base(9, 'villa', 'venta', 'Machala', 'prop-01', 'ofi-01'), precioVenta: 198000, piscina: false, jardin: true, estacionamientos: 3 },
  { ...base(10, 'local-comercial', 'venta-alquiler', 'Cuenca', 'prop-03', 'ofi-02'), precioVenta: 160000, precioAlquiler: 1000, tieneBodega: false, tieneAcondicionamiento: true, alturaLocalMetros: 3.5 },
  { ...base(11, 'terreno', 'venta', 'Loja', 'prop-05', 'ofi-03'), precioVenta: 76000 },
  { ...base(12, 'casa', 'alquiler', 'Machala', 'prop-01', 'ofi-01'), precioAlquiler: 780 },
  { ...base(13, 'departamento', 'venta-alquiler', 'Guayaquil', 'prop-02', 'ofi-02'), precioVenta: 125000, precioAlquiler: 720 },
  { ...base(14, 'villa', 'alquiler', 'Quito', 'prop-04', 'ofi-03'), precioAlquiler: 1400, piscina: true, jardin: true, estacionamientos: 2 },
  { ...base(15, 'local-comercial', 'venta', 'Machala', 'prop-01', 'ofi-01'), precioVenta: 210000, tieneBodega: true, tieneAcondicionamiento: false, alturaLocalMetros: 5 }
];

export const seedVisitas: Visita[] = [
  { id: 'vis-01', inmuebleId: 'inm-01', clienteId: 'cli-01', fechaHora: '2026-12-01T09:00', estado: 'programada' },
  { id: 'vis-02', inmuebleId: 'inm-02', clienteId: 'cli-02', fechaHora: '2026-12-01T10:30', estado: 'programada' },
  { id: 'vis-03', inmuebleId: 'inm-03', clienteId: 'cli-03', fechaHora: '2026-12-02T15:00', estado: 'realizada', observaciones: 'Cliente interesado.' },
  { id: 'vis-04', inmuebleId: 'inm-04', clienteId: 'cli-04', fechaHora: '2026-12-03T11:00', estado: 'programada' },
  { id: 'vis-05', inmuebleId: 'inm-05', clienteId: 'cli-05', fechaHora: '2026-12-03T16:00', estado: 'cancelada' },
  { id: 'vis-06', inmuebleId: 'inm-06', clienteId: 'cli-06', fechaHora: '2026-12-04T09:30', estado: 'programada' },
  { id: 'vis-07', inmuebleId: 'inm-07', clienteId: 'cli-01', fechaHora: '2026-12-04T14:00', estado: 'realizada' },
  { id: 'vis-08', inmuebleId: 'inm-08', clienteId: 'cli-02', fechaHora: '2026-12-05T10:00', estado: 'programada' },
  { id: 'vis-09', inmuebleId: 'inm-09', clienteId: 'cli-03', fechaHora: '2026-12-05T12:00', estado: 'programada' },
  { id: 'vis-10', inmuebleId: 'inm-10', clienteId: 'cli-04', fechaHora: '2026-12-06T15:30', estado: 'realizada' },
  { id: 'vis-11', inmuebleId: 'inm-11', clienteId: 'cli-05', fechaHora: '2026-12-07T09:00', estado: 'programada' },
  { id: 'vis-12', inmuebleId: 'inm-12', clienteId: 'cli-06', fechaHora: '2026-12-07T17:00', estado: 'cancelada' }
];
