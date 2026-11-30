import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class DashboardService {
  constructor(private readonly db: DataSource) {}

  async get() {
    const [propertyCounts, contractCounts, paymentCounts, guarantees, revenue, stateChart, cityChart, officeChart] = await Promise.all([
      this.db.query(`SELECT COUNT(*)::int total,
        COUNT(*) FILTER (WHERE estado = 'disponible')::int disponibles,
        COUNT(*) FILTER (WHERE estado = 'alquilado')::int alquilados
        FROM inmuebles`),
      this.db.query(`SELECT COUNT(*) FILTER (WHERE estado = 'activo')::int activos,
        COUNT(*) FILTER (WHERE estado = 'activo' AND fecha_fin BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days')::int proximos_a_vencer
        FROM contratos`),
      this.db.query(`SELECT COUNT(*) FILTER (WHERE saldo_pendiente > 0)::int pendientes,
        COUNT(*) FILTER (WHERE saldo_pendiente > 0 AND fecha_vencimiento < CURRENT_DATE)::int vencidos,
        COALESCE((SELECT SUM(a.valor) FROM abonos a
          WHERE date_trunc('month', a.fecha_pago) = date_trunc('month', CURRENT_DATE)), 0)::numeric ingresos
        FROM pagos WHERE estado <> 'anulado'`),
      this.db.query(`SELECT COALESCE(SUM(saldo_por_devolver), 0)::numeric pendiente_devolucion
        FROM garantias WHERE saldo_por_devolver > 0`),
      this.db.query(`SELECT to_char(m.mes, 'YYYY-MM') mes, COALESCE(SUM(a.valor), 0)::numeric valor
        FROM generate_series(date_trunc('month', CURRENT_DATE) - INTERVAL '5 months',
          date_trunc('month', CURRENT_DATE), INTERVAL '1 month') m(mes)
        LEFT JOIN abonos a ON date_trunc('month', a.fecha_pago) = m.mes
        GROUP BY m.mes ORDER BY m.mes`),
      this.db.query(`SELECT estado, COUNT(*)::int total FROM inmuebles GROUP BY estado ORDER BY estado`),
      this.db.query(`SELECT i.ciudad, COUNT(c.id)::int contratos
        FROM contratos c JOIN inmuebles i ON i.id = c.inmueble_id
        GROUP BY i.ciudad ORDER BY contratos DESC`),
      this.db.query(`SELECT o.nombre oficina, COUNT(c.id)::int inmuebles_alquilados
        FROM oficinas o LEFT JOIN contratos c ON c.oficina_id = o.id AND c.estado = 'activo'
        GROUP BY o.id, o.nombre ORDER BY inmuebles_alquilados DESC`),
    ]);
    const properties = propertyCounts[0];
    const occupancy = properties.total ? Math.round((properties.alquilados / properties.total) * 10000) / 100 : 0;
    return {
      inmuebles: { total: properties.total, disponibles: properties.disponibles, alquilados: properties.alquilados, porcentajeOcupacion: occupancy },
      contratos: contractCounts[0],
      pagos: { pendientes: paymentCounts[0].pendientes, vencidos: paymentCounts[0].vencidos, ingresos: Number(paymentCounts[0].ingresos) },
      garantias: { porDevolver: Number(guarantees[0].pendiente_devolucion) },
      graficos: {
        ingresosUltimosSeisMeses: revenue.map((item: any) => ({ mes: item.mes, valor: Number(item.valor) })),
        inmueblesPorEstado: stateChart,
        contratosPorCiudad: cityChart,
        cobradoVsPendiente: [{ tipo: 'cobrado', valor: Number((await this.db.query(`SELECT COALESCE(SUM(valor_pagado), 0)::numeric valor FROM pagos WHERE estado <> 'anulado'`))[0].valor) }, { tipo: 'pendiente', valor: Number((await this.db.query(`SELECT COALESCE(SUM(saldo_pendiente), 0)::numeric valor FROM pagos WHERE estado <> 'anulado'`))[0].valor) }],
        alquiladosPorOficina: officeChart,
      },
    };
  }
}
