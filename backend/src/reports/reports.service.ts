import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class ReportsService {
  constructor(private readonly db: DataSource) {}

  casas(ciudad?: string, min?: number, max?: number) {
    if (min !== undefined && min < 0 || max !== undefined && max < 0 || min !== undefined && max !== undefined && min > max) {
      throw new BadRequestException('Rango de precios inválido');
    }
    return this.db.query(`SELECT *, COALESCE(precio_venta, precio_alquiler) AS precio_consulta
      FROM inmuebles WHERE tipo = 'casa' AND estado = 'disponible'
      AND ($1::text IS NULL OR ciudad ILIKE '%' || $1 || '%')
      AND ($2::numeric IS NULL OR COALESCE(precio_venta, precio_alquiler) >= $2)
      AND ($3::numeric IS NULL OR COALESCE(precio_venta, precio_alquiler) <= $3)
      ORDER BY ciudad, precio_consulta`, [ciudad || null, min ?? null, max ?? null]);
  }

  alquilados() {
    return this.db.query(`SELECT i.*, c.id contrato_id, c.codigo contrato_codigo, c.fecha_inicio, c.fecha_fin, c.canon_mensual
      FROM inmuebles i JOIN contratos c ON c.inmueble_id = i.id AND c.estado = 'activo'
      ORDER BY i.ciudad, i.referencia`);
  }

  contratosProximos() {
    return this.db.query(`SELECT c.*, a.nombres, a.apellidos, a.email, i.referencia, i.ciudad
      FROM contratos c JOIN arrendatarios a ON a.id = c.arrendatario_id JOIN inmuebles i ON i.id = c.inmueble_id
      WHERE c.estado = 'activo' AND c.fecha_fin BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days'
      ORDER BY c.fecha_fin`);
  }

  arrendatariosMora() {
    return this.db.query(`SELECT DISTINCT a.id, a.identificacion, a.nombres, a.apellidos, a.email, a.telefono
      FROM arrendatarios a JOIN contratos c ON c.arrendatario_id = a.id JOIN pagos p ON p.contrato_id = c.id
      WHERE p.estado <> 'anulado' AND p.saldo_pendiente > 0 AND p.fecha_vencimiento < CURRENT_DATE
      ORDER BY a.apellidos, a.nombres`);
  }

  ingresos(query: { desde?: string; hasta?: string }) {
    this.validateRange(query.desde, query.hasta);
    return this.db.query(`SELECT date_trunc('month', a.fecha_pago)::date periodo, SUM(a.valor)::numeric total
      FROM abonos a WHERE ($1::date IS NULL OR a.fecha_pago >= $1)
      AND ($2::date IS NULL OR a.fecha_pago <= $2) GROUP BY 1 ORDER BY 1`, [query.desde ?? null, query.hasta ?? null]);
  }

  async historial(id: string) {
    const property = await this.db.query(`SELECT id, referencia, titulo, ciudad FROM inmuebles WHERE id = $1`, [id]);
    if (!property[0]) throw new NotFoundException('Inmueble no encontrado');
    return this.db.query(`SELECT c.*, a.nombres, a.apellidos, p.id pago_id, p.periodo, p.valor_pagado, p.saldo_pendiente
      FROM contratos c JOIN arrendatarios a ON a.id = c.arrendatario_id
      LEFT JOIN pagos p ON p.contrato_id = c.id WHERE c.inmueble_id = $1
      ORDER BY c.fecha_inicio DESC, p.periodo DESC`, [id]);
  }

  oficinasContratos() {
    return this.db.query(`SELECT o.id, o.nombre, o.ciudad, COUNT(c.id)::int contratos_activos
      FROM oficinas o LEFT JOIN contratos c ON c.oficina_id = o.id AND c.estado = 'activo'
      GROUP BY o.id ORDER BY contratos_activos DESC, o.nombre`);
  }

  pagosPendientes(arrendatarioId?: string) {
    return this.db.query(`SELECT p.*, c.codigo contrato_codigo, a.id arrendatario_id, a.nombres, a.apellidos, a.email
      FROM pagos p JOIN contratos c ON c.id = p.contrato_id JOIN arrendatarios a ON a.id = c.arrendatario_id
      WHERE p.estado <> 'anulado' AND p.saldo_pendiente > 0
      AND ($1::uuid IS NULL OR a.id = $1) ORDER BY p.fecha_vencimiento`, [arrendatarioId ?? null]);
  }

  ocupacion(query: { desde?: string; hasta?: string }) {
    this.validateRange(query.desde, query.hasta);
    const start = query.desde || new Date().toISOString().slice(0, 10);
    const end = query.hasta || new Date().toISOString().slice(0, 10);
    if (start >= end) throw new BadRequestException('El período debe tener una fecha final posterior a la inicial');
    return this.db.query(`SELECT i.id, i.referencia, i.ciudad,
      COALESCE(SUM(GREATEST(0, LEAST(c.fecha_fin, $2::date) - GREATEST(c.fecha_inicio, $1::date))), 0)::int dias_ocupados
      FROM inmuebles i LEFT JOIN contratos c ON c.inmueble_id = i.id AND c.estado = 'activo'
      AND c.fecha_inicio <= $2::date AND c.fecha_fin >= $1::date
      GROUP BY i.id ORDER BY dias_ocupados DESC, i.referencia`, [start, end]);
  }

  garantiasPendientes() {
    return this.db.query(`SELECT g.*, c.codigo contrato_codigo, a.nombres, a.apellidos, i.referencia
      FROM garantias g JOIN contratos c ON c.id = g.contrato_id
      JOIN arrendatarios a ON a.id = c.arrendatario_id JOIN inmuebles i ON i.id = c.inmueble_id
      WHERE g.saldo_por_devolver > 0 ORDER BY c.fecha_fin`);
  }

  exportar(query: {
    tipo: string;
    desde?: string;
    hasta?: string;
    ciudad?: string;
    precioMin?: number;
    precioMax?: number;
    inmuebleId?: string;
    arrendatarioId?: string;
  }) {
    this.validateRange(query.desde, query.hasta);
    if (query.tipo === 'casas') return this.casas(query.ciudad, query.precioMin, query.precioMax);
    if (query.tipo === 'alquilados') return this.alquilados();
    if (query.tipo === 'vencimientos') return this.contratosProximos();
    if (query.tipo === 'mora') return this.arrendatariosMora();
    if (query.tipo === 'contratos') return this.db.query(`SELECT codigo, estado, fecha_inicio, fecha_fin, canon_mensual, inmueble_id, arrendatario_id FROM contratos WHERE ($1::date IS NULL OR fecha_inicio >= $1) AND ($2::date IS NULL OR fecha_inicio <= $2) ORDER BY fecha_inicio`, [query.desde ?? null, query.hasta ?? null]);
    if (query.tipo === 'pagos') return this.db.query(`SELECT codigo, periodo, fecha_vencimiento, valor_mensual, valor_pagado, saldo_pendiente, estado FROM pagos WHERE ($1::date IS NULL OR periodo >= $1) AND ($2::date IS NULL OR periodo <= $2) ORDER BY periodo`, [query.desde ?? null, query.hasta ?? null]);
    if (query.tipo === 'ingresos') return this.db.query(`SELECT fecha_pago, metodo_pago, valor, comprobante, pago_id FROM abonos WHERE ($1::date IS NULL OR fecha_pago >= $1) AND ($2::date IS NULL OR fecha_pago <= $2) ORDER BY fecha_pago`, [query.desde ?? null, query.hasta ?? null]);
    if (query.tipo === 'historial') {
      if (!query.inmuebleId) throw new BadRequestException('Se requiere el ID del inmueble para exportar su historial');
      return this.historial(query.inmuebleId);
    }
    if (query.tipo === 'oficinas') return this.oficinasContratos();
    if (query.tipo === 'pendientes') return this.pagosPendientes(query.arrendatarioId);
    if (query.tipo === 'ocupacion') return this.ocupacion(query);
    if (query.tipo === 'garantias') return this.garantiasPendientes();
    if (query.tipo === 'estado-cuenta') {
      if (!query.arrendatarioId) throw new BadRequestException('Se requiere el ID del arrendatario para exportar su estado de cuenta');
      return this.estadoCuenta(query.arrendatarioId);
    }
    throw new BadRequestException('Tipo de exportación inválido');
  }

  estadoCuenta(arrendatarioId: string) {
    return this.db.query(`SELECT a.id arrendatario_id, a.identificacion, a.nombres, a.apellidos,
      c.codigo contrato_codigo, c.estado estado_contrato, c.fecha_inicio, c.fecha_fin, c.canon_mensual,
      p.codigo pago_codigo, p.periodo, p.fecha_vencimiento, p.valor_mensual, p.valor_pagado,
      p.saldo_pendiente, p.estado estado_pago
      FROM arrendatarios a
      LEFT JOIN contratos c ON c.arrendatario_id = a.id
      LEFT JOIN pagos p ON p.contrato_id = c.id AND p.estado <> 'anulado'
      WHERE a.id = $1
      ORDER BY c.fecha_inicio DESC NULLS LAST, p.periodo DESC NULLS LAST`, [arrendatarioId]);
  }

  private validateRange(desde?: string, hasta?: string) {
    if (desde && hasta && desde > hasta) throw new BadRequestException('La fecha inicial no puede ser posterior a la fecha final');
  }
}
