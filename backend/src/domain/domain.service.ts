import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, Repository, SelectQueryBuilder } from 'typeorm';
import { PaginationDto } from '../shared/pagination.dto';
import {
  Abono, Arrendatario, Contrato, Garantia, Inmueble, MovimientoGarantia, Oficina, Pago,
  Propietario, Usuario, Visita,
} from './entities';
import { hash } from 'bcryptjs';

export interface AuthUser { id: string; rol: string; arrendatarioId?: string | null }

export class EntityCrudService<T extends { id: string }> {
  constructor(
    protected readonly repository: Repository<T>,
    private readonly searchColumns: string[],
    private readonly filterColumns: string[],
    private readonly tenantRelation?: 'arrendatarioId' | 'contratoId' | 'visita',
    private readonly priceColumn?: string,
  ) {}

  async list(query: PaginationDto, user: AuthUser) {
    const qb = this.repository.createQueryBuilder('item');
    this.applyTenantScope(qb, user);
    for (const field of this.filterColumns) {
      const value = (query as any)[field];
      if (value !== undefined && value !== '') qb.andWhere(`item.${field} = :${field}`, { [field]: value });
    }
    if (query.ciudad && this.filterColumns.includes('ciudad')) qb.andWhere('item.ciudad ILIKE :ciudad', { ciudad: `%${query.ciudad}%` });
    if (query.tipo && this.filterColumns.includes('tipo')) qb.andWhere('item.tipo = :tipo', { tipo: query.tipo });
    if (query.estado && this.filterColumns.includes('estado')) qb.andWhere('item.estado = :estado', { estado: query.estado });
    if (query.modalidad && this.filterColumns.includes('modalidad')) qb.andWhere('item.modalidad = :modalidad', { modalidad: query.modalidad });
    if (query.oficinaId && this.filterColumns.includes('oficinaId')) qb.andWhere('item.oficinaId = :oficinaId', { oficinaId: query.oficinaId });
    if (query.arrendatarioId && this.filterColumns.includes('arrendatarioId')) qb.andWhere('item.arrendatarioId = :arrendatarioId', { arrendatarioId: query.arrendatarioId });
    if (query.contratoId && this.filterColumns.includes('contratoId')) qb.andWhere('item.contratoId = :contratoId', { contratoId: query.contratoId });
    if (this.priceColumn && query.precioMin !== undefined) qb.andWhere(`item.${this.priceColumn} >= :precioMin`, { precioMin: query.precioMin });
    if (this.priceColumn && query.precioMax !== undefined) qb.andWhere(`item.${this.priceColumn} <= :precioMax`, { precioMax: query.precioMax });
    if (query.desde && this.filterColumns.includes('fechaInicio')) qb.andWhere('item.fechaInicio >= :desde', { desde: query.desde });
    if (query.hasta && this.filterColumns.includes('fechaFin')) qb.andWhere('item.fechaFin <= :hasta', { hasta: query.hasta });
    if (query.search?.trim()) {
      qb.andWhere(`(${this.searchColumns.map((column, i) => `CAST(item.${column} AS TEXT) ILIKE :search${i}`).join(' OR ')})`,
        Object.fromEntries(this.searchColumns.map((_, i) => [`search${i}`, `%${query.search!.trim()}%`])));
    }
    const sort = this.repository.metadata.findColumnWithPropertyName(query.sortBy) ? query.sortBy : 'createdAt';
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const [items, total] = await qb.orderBy(`item.${sort}`, query.sortOrder || 'DESC')
      .skip((page - 1) * limit).take(limit).getManyAndCount();
    return { items, total, page, limit };
  }

  async findOne(id: string, user: AuthUser): Promise<T> {
    const qb = this.repository.createQueryBuilder('item').where('item.id = :id', { id });
    this.applyTenantScope(qb, user);
    const record = await qb.getOne();
    if (!record) throw new NotFoundException('Registro no encontrado');
    return record;
  }

  async create(dto: Record<string, any>) {
    const data = { ...dto };
    if (this.repository.metadata.target === Usuario && data.password) {
      data.passwordHash = await hash(data.password, 12);
      delete data.password;
    }
    return this.safe(await this.repository.save(this.repository.create(data as any) as any));
  }

  async update(id: string, dto: Record<string, any>) {
    const current = await this.repository.findOneBy({ id } as any);
    if (!current) throw new NotFoundException('Registro no encontrado');
    const data = { ...dto };
    if (this.repository.metadata.target === Usuario && data.password) {
      data.passwordHash = await hash(data.password, 12);
      delete data.password;
    }
    return this.safe(await this.repository.save(Object.assign(current, data)));
  }

  async remove(id: string) {
    const current = await this.repository.findOneBy({ id } as any);
    if (!current) throw new NotFoundException('Registro no encontrado');
    await this.repository.remove(current);
    return { deleted: true };
  }

  protected applyTenantScope(qb: SelectQueryBuilder<T>, user: AuthUser) {
    if (user.rol !== 'arrendatario') return;
    if (!user.arrendatarioId) throw new ForbiddenException('El usuario no tiene un arrendatario asociado');
    if (this.tenantRelation === 'arrendatarioId') {
      qb.andWhere('item.arrendatarioId = :tenantId', { tenantId: user.arrendatarioId });
    } else if (this.tenantRelation === 'contratoId') {
      qb.innerJoin(Contrato, 'contrato_scope', 'contrato_scope.id = item.contratoId')
        .andWhere('contrato_scope.arrendatarioId = :tenantId', { tenantId: user.arrendatarioId });
    } else if (this.tenantRelation === 'visita') {
      qb.andWhere('item.arrendatarioId = :tenantId', { tenantId: user.arrendatarioId });
    }
  }

  private safe<R>(record: R): R {
    if (this.repository.metadata.target === Usuario && record && typeof record === 'object') {
      const { passwordHash, ...safeRecord } = record as any;
      return safeRecord;
    }
    return record;
  }
}

@Injectable()
export class ContratoService extends EntityCrudService<Contrato> {
  constructor(repository: Repository<Contrato>, private readonly dataSource: DataSource) {
    super(repository, ['codigo', 'estado'], ['estado', 'inmuebleId', 'arrendatarioId', 'oficinaId', 'fechaInicio', 'fechaFin'], 'arrendatarioId');
  }

  async create(dto: Record<string, any>) {
    return this.dataSource.transaction(async manager => {
      const inmueble = await manager.findOne(Inmueble, {
        where: { id: dto.inmuebleId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!inmueble) throw new NotFoundException('Inmueble no encontrado');
      if (dto.fechaFin <= dto.fechaInicio) throw new BadRequestException('La fecha final debe ser posterior a la inicial');
      if (Number(dto.canonMensual) <= 0) throw new BadRequestException('El canon debe ser positivo');
      if (Number(dto.garantia || 0) < 0) throw new BadRequestException('La garantía no puede ser negativa');
      this.assertRentalProperty(inmueble);
      await this.assertNoOverlap(manager, dto.inmuebleId, dto.fechaInicio, dto.fechaFin);
      const contract = manager.create(Contrato, {
        ...dto,
        codigo: dto.codigo || `CON-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        propietarioId: dto.propietarioId || inmueble.propietarioId,
        oficinaId: dto.oficinaId || inmueble.oficinaId,
        estado: dto.estado || 'pendiente',
        canonMensual: Number(dto.canonMensual).toFixed(2),
        garantia: Number(dto.garantia || 0).toFixed(2),
      });
      const saved = await manager.save(contract);
      if (saved.estado === 'activo') {
        await manager.update(Inmueble, { id: inmueble.id }, { estado: 'alquilado' });
      }
      return saved;
    });
  }

  async update(id: string, dto: Record<string, any>) {
    return this.dataSource.transaction(async manager => {
      const current = await manager.findOne(Contrato, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!current) throw new NotFoundException('Contrato no encontrado');
      const next = { ...current, ...dto };
      if (next.fechaFin <= next.fechaInicio) throw new BadRequestException('La fecha final debe ser posterior a la inicial');
      if (Number(next.canonMensual) <= 0) throw new BadRequestException('El canon debe ser positivo');
      const previousState = current.estado;
      if (next.estado === 'activo') {
        const property = await manager.findOne(Inmueble, {
          where: { id: next.inmuebleId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!property) throw new NotFoundException('Inmueble no encontrado');
        this.assertRentalProperty(property);
        await this.assertNoOverlap(manager, next.inmuebleId, next.fechaInicio, next.fechaFin, id);
      }
      const saved = await manager.save(Contrato, next);
      for (const inmuebleId of new Set([current.inmuebleId, saved.inmuebleId])) {
        const active = await manager.count(Contrato, { where: { inmuebleId, estado: 'activo' } });
        if (active > 0) {
          await manager.update(Inmueble, { id: inmuebleId }, { estado: 'alquilado' });
        } else if (previousState === 'activo' || saved.estado === 'activo') {
          await manager.update(Inmueble, { id: inmuebleId }, { estado: 'disponible' });
        }
      }
      return saved;
    });
  }

  async remove(id: string) {
    return this.dataSource.transaction(async manager => {
      const contract = await manager.findOne(Contrato, { where: { id } });
      if (!contract) throw new NotFoundException('Contrato no encontrado');
      const payments = await manager.count(Pago, { where: { contratoId: id } });
      const guarantee = await manager.count(Garantia, { where: { contratoId: id } });
      if (payments || guarantee) throw new ConflictException('No se puede eliminar físicamente un contrato con pagos o garantía; cambie su estado a cancelado');
      await manager.delete(Contrato, id);
      if (contract.estado === 'activo') {
        const active = await manager.count(Contrato, { where: { inmuebleId: contract.inmuebleId, estado: 'activo' } });
        if (!active) await manager.update(Inmueble, { id: contract.inmuebleId }, { estado: 'disponible' });
      }
      return { deleted: true };
    });
  }

  private async assertNoOverlap(manager: EntityManager, inmuebleId: string, start: string, end: string, excludeId?: string) {
    const qb = manager.createQueryBuilder(Contrato, 'c')
      .where('c.inmuebleId = :inmuebleId', { inmuebleId })
      .andWhere("c.estado IN ('pendiente', 'activo')")
      .andWhere('c.fechaInicio <= :end AND c.fechaFin >= :start', { start, end });
    if (excludeId) qb.andWhere('c.id != :excludeId', { excludeId });
    if (await qb.getOne()) throw new ConflictException('El inmueble ya tiene un contrato que se solapa con ese período');
  }

  private assertRentalProperty(property: Inmueble) {
    if (!['alquiler', 'venta-alquiler'].includes(property.modalidad)) {
      throw new ConflictException('El inmueble no está publicado para alquiler');
    }
    if (['reservado', 'vendido', 'mantenimiento'].includes(property.estado)) {
      throw new ConflictException('El inmueble no se puede alquilar en su estado actual');
    }
  }
}

@Injectable()
export class PagoService extends EntityCrudService<Pago> {
  constructor(repository: Repository<Pago>, private readonly dataSource: DataSource) {
    super(repository, ['codigo', 'estado', 'periodo'], ['estado', 'contratoId'], 'contratoId');
  }

  async create(dto: Record<string, any>) {
    const contract = await this.repository.manager.findOne(Contrato, { where: { id: dto.contratoId } });
    if (!contract) throw new NotFoundException('Contrato no encontrado');
    const amount = Number(contract.canonMensual);
    if (amount <= 0) throw new BadRequestException('El canon pactado debe ser positivo');
    return this.repository.save(this.repository.create({
      ...dto,
      codigo: dto.codigo || `PAG-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      periodo: `${dto.periodo.slice(0, 7)}-01`,
      valorMensual: amount.toFixed(2),
      valorPagado: '0.00',
      saldoPendiente: amount.toFixed(2),
      estado: 'pendiente',
    }));
  }

  async abonar(id: string, dto: Record<string, any>) {
    return this.dataSource.transaction(async manager => {
      const payment = await manager.findOne(Pago, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!payment) throw new NotFoundException('Pago no encontrado');
      const value = Number(dto.valor);
      const remaining = Number(payment.saldoPendiente);
      if (!Number.isFinite(value) || value <= 0) throw new BadRequestException('El abono debe ser positivo');
      if (value > remaining) throw new BadRequestException('El abono no puede superar el saldo pendiente');
      const paid = Number(payment.valorPagado) + value;
      payment.valorPagado = paid.toFixed(2);
      payment.saldoPendiente = Math.max(0, remaining - value).toFixed(2);
      payment.estado = Number(payment.saldoPendiente) === 0 ? 'pagado' : 'parcial';
      payment.fechaPago = dto.fechaPago || new Date().toISOString().slice(0, 10);
      payment.metodoPago = dto.metodoPago || payment.metodoPago;
      payment.comprobante = dto.comprobante || payment.comprobante;
      payment.observaciones = dto.observaciones || payment.observaciones;
      const saved = await manager.save(payment);
      await manager.save(Abono, manager.create(Abono, ({
        pagoId: id,
        valor: value.toFixed(2),
        fechaPago: payment.fechaPago,
        metodoPago: dto.metodoPago || null,
        comprobante: dto.comprobante || null,
        observaciones: dto.observaciones || null,
      } as any)));
      return saved;
    });
  }

  async update(_id: string, _dto: Record<string, any>): Promise<never> {
    throw new BadRequestException('Las obligaciones de pago no se editan; registre abonos en el endpoint /abonos');
  }

  async remove(id: string): Promise<{ deleted: boolean }> {
    const payment = await this.repository.findOneBy({ id } as any);
    if (!payment) throw new NotFoundException('Pago no encontrado');
    payment.estado = 'anulado';
    await this.repository.save(payment);
    return { deleted: true };
  }
}

@Injectable()
export class GarantiaService extends EntityCrudService<Garantia> {
  constructor(repository: Repository<Garantia>, private readonly dataSource: DataSource) {
    super(repository, ['observaciones'], ['contratoId']);
  }

  async create(dto: Record<string, any>) {
    const contract = await this.repository.manager.findOne(Contrato, { where: { id: dto.contratoId } });
    if (!contract) throw new NotFoundException('Contrato no encontrado');
    if (await this.repository.exists({ where: { contratoId: dto.contratoId } })) throw new ConflictException('El contrato ya tiene una garantía registrada');
    const value = Number(dto.valorRecibido);
    if (value < 0) throw new BadRequestException('La garantía no puede ser negativa');
    return this.repository.save(this.repository.create({
      ...dto, valorRecibido: value.toFixed(2), valorDescontado: '0.00',
      valorDevuelto: '0.00', saldoPorDevolver: value.toFixed(2),
    }));
  }

  async movimiento(id: string, dto: Record<string, any>) {
    return this.dataSource.transaction(async manager => {
      const guarantee = await manager.findOne(Garantia, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!guarantee) throw new NotFoundException('Garantía no encontrada');
      const value = Number(dto.valor);
      const balance = Number(guarantee.saldoPorDevolver);
      if (value <= 0 || value > balance) throw new BadRequestException('El movimiento debe ser positivo y no superar el saldo');
      if (dto.tipo === 'descuento') guarantee.valorDescontado = (Number(guarantee.valorDescontado) + value).toFixed(2);
      else if (dto.tipo === 'devolucion') guarantee.valorDevuelto = (Number(guarantee.valorDevuelto) + value).toFixed(2);
      else throw new BadRequestException('Tipo de movimiento inválido');
      guarantee.saldoPorDevolver = (balance - value).toFixed(2);
      const saved = await manager.save(guarantee);
      await manager.save(MovimientoGarantia, manager.create(MovimientoGarantia, {
        garantiaId: id, tipo: dto.tipo, valor: value.toFixed(2),
        justificacion: dto.justificacion, fecha: dto.fecha || new Date().toISOString().slice(0, 10),
      }));
      return saved;
    });
  }

  async update(id: string, dto: Record<string, any>) {
    const guarantee = await this.repository.findOneBy({ id });
    if (!guarantee) throw new NotFoundException('Garantía no encontrada');
    return this.repository.save(Object.assign(guarantee, { observaciones: dto.observaciones ?? guarantee.observaciones }));
  }

  async remove(id: string) {
    const guarantee = await this.repository.findOneBy({ id });
    if (!guarantee) throw new NotFoundException('Garantía no encontrada');
    const count = await this.repository.manager.count(MovimientoGarantia, { where: { garantiaId: id } });
    if (count) throw new ConflictException('No se puede eliminar una garantía con movimientos económicos');
    await this.repository.remove(guarantee);
    return { deleted: true };
  }
}
