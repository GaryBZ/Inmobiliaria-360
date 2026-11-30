import {
  Body, Controller, Delete, Get, Param, Patch, Post, Query, Req, UseGuards,
  BadRequestException, ForbiddenException, NotFoundException, ParseUUIDPipe,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { Request } from 'express';
import { DataSource, Repository } from 'typeorm';
import { basename, extname, join } from 'node:path';
import { unlink } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PaginationDto } from '../shared/pagination.dto';
import { AuthUser, ContratoService, EntityCrudService, GarantiaService, PagoService } from './domain.service';
import {
  Arrendatario, Contrato, Garantia, Inmueble, MovimientoGarantia, Oficina, Pago,
  Propietario, Usuario, Visita,
} from './entities';
import {
  AbonoDto, ActualizarArrendatarioDto, ActualizarContratoDto, ActualizarInmuebleDto,
  ActualizarOficinaDto, ActualizarPropietarioDto, ActualizarUsuarioDto, ActualizarVisitaDto,
  ArrendatarioDto, ContratoDto, GarantiaDto, ImagenInmuebleDto, InmuebleDto, MovimientoGarantiaDto, OficinaDto,
  PagoDto, PropietarioDto, UsuarioDto, VisitaDto,
} from './dtos';

type RequestWithUser = Request & { user: AuthUser };

abstract class CrudController<T extends { id: string }> {
  protected constructor(
    protected readonly service: EntityCrudService<T>,
    private readonly allowTenantRead = false,
    private readonly agentAccess: 'none' | 'read' | 'full' = 'none',
  ) {}

  @Get()
  list(@Query() query: PaginationDto, @Req() req: RequestWithUser) {
    this.authorize(req.user, true);
    return this.service.list(query, req.user);
  }

  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string, @Req() req: RequestWithUser) {
    this.authorize(req.user, true);
    return this.service.findOne(id, req.user);
  }

  @Post()
  create(@Body() body: Record<string, any>, @Req() req: RequestWithUser) {
    this.authorize(req.user, false);
    return this.service.create(body);
  }

  @Patch(':id')
  update(@Param('id', ParseUUIDPipe) id: string, @Body() body: Record<string, any>, @Req() req: RequestWithUser) {
    this.authorize(req.user, false);
    return this.service.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: RequestWithUser) {
    this.authorize(req.user, false);
    return this.service.remove(id);
  }

  private authorize(user: AuthUser, read: boolean) {
    if (user.rol === 'admin') return;
    if (read && this.allowTenantRead && user.rol === 'arrendatario') return;
    if (user.rol === 'agente' &&
        (this.agentAccess === 'full' || (read && this.agentAccess === 'read'))) return;
    throw new ForbiddenException('No tiene permisos para esta operación');
  }
}

class CatalogQueryDto extends PaginationDto {
  @IsOptional() @IsString() canton?: string;
  @IsOptional() @IsString() zona?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) superficieMin?: number;
}

@ApiTags('catalogo')
@Controller('catalogo/inmuebles')
export class CatalogController {
  constructor(@InjectRepository(Inmueble) private readonly properties: Repository<Inmueble>) {}

  @Get()
  async list(@Query() query: CatalogQueryDto) {
    const qb = this.properties.createQueryBuilder('item')
      .leftJoin('oficinas', 'office', 'office.id = item.oficinaId')
      .addSelect('office.nombre', 'office_nombre')
      .addSelect('office.custodia_llaves', 'office_custodia_llaves');
    if (query.ciudad) qb.andWhere('item.ciudad ILIKE :ciudad', { ciudad: `%${query.ciudad}%` });
    if (query.canton) qb.andWhere('item.canton ILIKE :canton', { canton: `%${query.canton}%` });
    if (query.zona) qb.andWhere('item.zona ILIKE :zona', { zona: `%${query.zona}%` });
    if (query.tipo) qb.andWhere('item.tipo = :tipo', { tipo: query.tipo });
    if (query.estado) qb.andWhere('item.estado = :estado', { estado: query.estado });
    if (query.modalidad === 'venta') qb.andWhere("item.modalidad IN ('venta', 'venta-alquiler')");
    if (query.modalidad === 'alquiler') qb.andWhere("item.modalidad IN ('alquiler', 'venta-alquiler')");
    if (query.modalidad === 'venta-alquiler') qb.andWhere("item.modalidad = 'venta-alquiler'");
    if (query.superficieMin !== undefined) qb.andWhere('item.superficie >= :superficieMin', { superficieMin: query.superficieMin });
    const price = "CASE WHEN item.modalidad = 'alquiler' THEN item.precioAlquiler ELSE COALESCE(item.precioVenta, item.precioAlquiler) END";
    if (query.precioMin !== undefined) qb.andWhere(`${price} >= :precioMin`, { precioMin: query.precioMin });
    if (query.precioMax !== undefined) qb.andWhere(`${price} <= :precioMax`, { precioMax: query.precioMax });
    if (query.search?.trim()) {
      qb.andWhere('(item.referencia ILIKE :search OR item.titulo ILIKE :search OR item.descripcion ILIKE :search OR item.ciudad ILIKE :search OR item.direccion ILIKE :search)',
        { search: `%${query.search.trim()}%` });
    }

    const sortable: Record<string, string> = {
      createdAt: 'item.createdAt',
      referencia: 'item.referencia',
      ciudad: 'item.ciudad',
      tipo: 'item.tipo',
      superficie: 'item.superficie',
      precioVenta: 'item.precioVenta',
      precioAlquiler: 'item.precioAlquiler',
    };
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const [result, total] = await Promise.all([
      qb.clone().orderBy(sortable[query.sortBy] ?? 'item.createdAt', query.sortOrder || 'DESC')
        .skip((page - 1) * limit).take(limit).getRawAndEntities(),
      qb.getCount(),
    ]);
    return {
      items: result.entities.map((item, index) => ({
        ...item,
        oficinaNombre: result.raw[index]?.office_nombre ?? '',
        oficinaCustodiaLlaves: Boolean(result.raw[index]?.office_custodia_llaves),
      })),
      total,
      page,
      limit,
    };
  }

  @Get(':id')
  async findOne(@Param('id', ParseUUIDPipe) id: string) {
    const result = await this.properties.createQueryBuilder('item')
      .leftJoin('oficinas', 'office', 'office.id = item.oficinaId')
      .addSelect('office.nombre', 'office_nombre')
      .addSelect('office.custodia_llaves', 'office_custodia_llaves')
      .where('item.id = :id', { id })
      .getRawAndEntities();
    const item = result.entities[0];
    if (!item) throw new NotFoundException('Inmueble no encontrado');
    return {
      ...item,
      oficinaNombre: result.raw[0]?.office_nombre ?? '',
      oficinaCustodiaLlaves: Boolean(result.raw[0]?.office_custodia_llaves),
    };
  }
}

@ApiTags('inmuebles')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('inmuebles')
export class InmueblesController extends CrudController<Inmueble> {
  constructor(@InjectRepository(Inmueble) repo: Repository<Inmueble>) {
    super(new EntityCrudService(repo, ['referencia', 'titulo', 'descripcion', 'ciudad', 'direccion'], ['ciudad', 'tipo', 'estado', 'modalidad', 'oficinaId'], undefined, 'precioAlquiler'), false, 'full');
    this.inmuebles = repo;
  }
  private readonly inmuebles: Repository<Inmueble>;
  @Post() override create(@Body() body: InmuebleDto, @Req() req: RequestWithUser) {
    this.validateProperty(body);
    return super.create(body, req);
  }
  @Patch(':id') override async update(@Param('id', ParseUUIDPipe) id: string, @Body() body: ActualizarInmuebleDto, @Req() req: RequestWithUser) {
    const current = await this.inmuebles.findOneBy({ id });
    if (!current) throw new NotFoundException('Inmueble no encontrado');
    this.validateProperty({ ...current, ...body });
    return super.update(id, body, req);
  }

  @Post(':id/imagenes')
  async attachImage(@Param('id', ParseUUIDPipe) id: string, @Body() body: ImagenInmuebleDto, @Req() req: RequestWithUser) {
    this.requireAgent(req.user);
    const imageName = basename(body.url);
    if (!body.url.startsWith('/uploads/') || imageName !== body.url.slice('/uploads/'.length) ||
      !/^[\w.-]+\.(jpg|jpeg|png|webp)$/i.test(imageName)) {
      throw new BadRequestException('La imagen debe ser una carga válida de /uploads');
    }
    const path = join(process.cwd(), process.env.UPLOAD_DIR || 'uploads', imageName);
    if (!existsSync(path)) throw new NotFoundException('Archivo de imagen no encontrado');
    const property = await this.inmuebles.findOneBy({ id });
    if (!property) throw new NotFoundException('Inmueble no encontrado');
    const images = [...(property.imagenes || [])].filter(image => image.url !== body.url);
    if (body.principal) images.forEach(image => { image.principal = false; });
    images.push({ url: body.url, principal: Boolean(body.principal) });
    property.imagenes = images;
    return this.inmuebles.save(property);
  }

  @Delete(':id/imagenes/:filename')
  async deleteImage(@Param('id', ParseUUIDPipe) id: string, @Param('filename') filename: string, @Req() req: RequestWithUser) {
    this.requireAgent(req.user);
    const safeName = basename(filename);
    if (safeName !== filename || !/^[\w.-]+\.(jpg|jpeg|png|webp)$/i.test(safeName)) {
      throw new BadRequestException('Nombre de archivo inválido');
    }
    const property = await this.inmuebles.findOneBy({ id });
    if (!property) throw new NotFoundException('Inmueble no encontrado');
    const url = `/uploads/${safeName}`;
    if (!property.imagenes.some(image => image.url === url)) throw new NotFoundException('La imagen no pertenece al inmueble');
    property.imagenes = property.imagenes.filter(image => image.url !== url);
    await this.inmuebles.save(property);
    try { await unlink(join(process.cwd(), process.env.UPLOAD_DIR || 'uploads', safeName)); } catch {}
    return { deleted: true };
  }

  private requireAgent(user: AuthUser) {
    if (!['admin', 'agente'].includes(user.rol)) throw new ForbiddenException();
  }

  private validateProperty(property: {
    modalidad?: string;
    precioVenta?: number | string | null;
    precioAlquiler?: number | string | null;
    tipo?: string;
    piscina?: boolean;
    jardin?: boolean;
    estacionamientos?: number;
    tieneBodega?: boolean;
    tieneAcondicionamiento?: boolean;
    alturaLocalMetros?: number | string | null;
  }) {
    if (property.modalidad === 'venta' || property.modalidad === 'venta-alquiler') {
      if (property.precioVenta === undefined || property.precioVenta === null) {
        throw new BadRequestException('La modalidad seleccionada requiere un precio de venta');
      }
    }
    if (property.modalidad === 'alquiler' || property.modalidad === 'venta-alquiler') {
      if (property.precioAlquiler === undefined || property.precioAlquiler === null) {
        throw new BadRequestException('La modalidad seleccionada requiere un precio de alquiler');
      }
    }
    if (property.tipo === 'villa' &&
        (typeof property.piscina !== 'boolean' || typeof property.jardin !== 'boolean' ||
         property.estacionamientos === undefined || property.estacionamientos < 0)) {
      throw new BadRequestException('Una villa requiere piscina, jardín y estacionamientos definidos');
    }
    if (property.tipo === 'local-comercial' &&
        (typeof property.tieneBodega !== 'boolean' || typeof property.tieneAcondicionamiento !== 'boolean' ||
         property.alturaLocalMetros === undefined || property.alturaLocalMetros === null || Number(property.alturaLocalMetros) < 0)) {
      throw new BadRequestException('Un local comercial requiere bodega, acondicionamiento y altura definidos');
    }
  }
}

@ApiTags('propietarios')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('propietarios')
export class PropietariosController extends CrudController<Propietario> {
  constructor(@InjectRepository(Propietario) repo: Repository<Propietario>) {
    super(new EntityCrudService(repo, ['identificacion', 'nombres', 'apellidos', 'email', 'telefono'], ['activo']), false, 'read');
  }
  @Post() override create(@Body() body: PropietarioDto, @Req() req: RequestWithUser) { return super.create(body, req); }
  @Patch(':id') override update(@Param('id', ParseUUIDPipe) id: string, @Body() body: ActualizarPropietarioDto, @Req() req: RequestWithUser) { return super.update(id, body, req); }
}

@ApiTags('oficinas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('oficinas')
export class OficinasController extends CrudController<Oficina> {
  constructor(@InjectRepository(Oficina) repo: Repository<Oficina>) {
    super(new EntityCrudService(repo, ['nombre', 'ciudad', 'direccion', 'email'], ['ciudad', 'activa']), false, 'read');
  }
  @Post() override create(@Body() body: OficinaDto, @Req() req: RequestWithUser) { return super.create(body, req); }
  @Patch(':id') override update(@Param('id', ParseUUIDPipe) id: string, @Body() body: ActualizarOficinaDto, @Req() req: RequestWithUser) { return super.update(id, body, req); }
}

@ApiTags('arrendatarios')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('arrendatarios')
export class ArrendatariosController extends CrudController<Arrendatario> {
  constructor(@InjectRepository(Arrendatario) repo: Repository<Arrendatario>) {
    super(new EntityCrudService(repo, ['identificacion', 'nombres', 'apellidos', 'email', 'telefono'], ['estado']), false, 'full');
  }
  @Post() override create(@Body() body: ArrendatarioDto, @Req() req: RequestWithUser) { return super.create(body, req); }
  @Patch(':id') override update(@Param('id', ParseUUIDPipe) id: string, @Body() body: ActualizarArrendatarioDto, @Req() req: RequestWithUser) { return super.update(id, body, req); }
}

@ApiTags('contratos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('contratos')
export class ContratosController extends CrudController<Contrato> {
  constructor(@InjectRepository(Contrato) repo: Repository<Contrato>, ds: DataSource) {
    super(new ContratoService(repo, ds), true, 'full');
  }
  @Post() override create(@Body() body: ContratoDto, @Req() req: RequestWithUser) { return super.create(body, req); }
  @Patch(':id') override update(@Param('id', ParseUUIDPipe) id: string, @Body() body: ActualizarContratoDto, @Req() req: RequestWithUser) { return super.update(id, body, req); }
}

@ApiTags('pagos')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('pagos')
export class PagosController extends CrudController<Pago> {
  private readonly payments: PagoService;
  constructor(@InjectRepository(Pago) repo: Repository<Pago>, ds: DataSource) {
    const service = new PagoService(repo, ds);
    super(service, true, 'read');
    this.payments = service;
  }
  @Post() override create(@Body() body: PagoDto, @Req() req: RequestWithUser) { return super.create(body, req); }
  @Post(':id/abonos')
  abonar(@Param('id', ParseUUIDPipe) id: string, @Body() body: AbonoDto, @Req() req: RequestWithUser) {
    if (req.user.rol !== 'admin') {
      return this.payments.findOne(id, req.user).then(() => { throw new ForbiddenException('No tiene permisos para registrar abonos'); });
    }
    return this.payments.abonar(id, body);
  }
  @Patch(':id') override update(@Param('id', ParseUUIDPipe) id: string, @Body() body: Record<string, any>, @Req() req: RequestWithUser) {
    if (req.user.rol !== 'admin') throw new ForbiddenException('No tiene permisos para esta operación');
    return this.payments.update(id, body);
  }
  @Delete(':id') override remove(@Param('id', ParseUUIDPipe) id: string, @Req() req: RequestWithUser) {
    if (req.user.rol !== 'admin') throw new ForbiddenException('No tiene permisos para esta operación');
    return this.payments.remove(id);
  }
}

@ApiTags('garantias')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('garantias')
export class GarantiasController extends CrudController<Garantia> {
  private readonly guarantees: GarantiaService;
  private readonly movements: Repository<MovimientoGarantia>;
  constructor(@InjectRepository(Garantia) repo: Repository<Garantia>, @InjectRepository(MovimientoGarantia) movements: Repository<MovimientoGarantia>, ds: DataSource) {
    const service = new GarantiaService(repo, ds);
    super(service);
    this.guarantees = service;
    this.movements = movements;
  }
  @Post() override create(@Body() body: GarantiaDto, @Req() req: RequestWithUser) { return super.create(body, req); }
  @Post(':id/movimientos')
  movimiento(@Param('id', ParseUUIDPipe) id: string, @Body() body: MovimientoGarantiaDto, @Req() req: RequestWithUser) {
    if (req.user.rol !== 'admin') throw new ForbiddenException('No tiene permisos para registrar movimientos');
    return this.guarantees.movimiento(id, body);
  }
  @Get(':id/movimientos')
  async historial(@Param('id', ParseUUIDPipe) id: string, @Req() req: RequestWithUser) {
    if (req.user.rol !== 'admin') throw new ForbiddenException('No tiene permisos para consultar garantías');
    if (!await this.movements.manager.findOne(Garantia, { where: { id } })) throw new NotFoundException('Garantía no encontrada');
    return this.movements.find({ where: { garantiaId: id }, order: { fecha: 'ASC', createdAt: 'ASC' } });
  }
}

@ApiTags('visitas')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('visitas')
export class VisitasController extends CrudController<Visita> {
  constructor(@InjectRepository(Visita) repo: Repository<Visita>) {
    super(new EntityCrudService(repo, ['estado', 'observaciones'], ['estado', 'inmuebleId', 'arrendatarioId', 'fechaHora'], 'visita'), false, 'full');
  }
  @Post() override create(@Body() body: VisitaDto, @Req() req: RequestWithUser) { return super.create(body, req); }
  @Patch(':id') override update(@Param('id', ParseUUIDPipe) id: string, @Body() body: ActualizarVisitaDto, @Req() req: RequestWithUser) { return super.update(id, body, req); }
}

@ApiTags('usuarios')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('usuarios')
export class UsuariosController extends CrudController<Usuario> {
  constructor(@InjectRepository(Usuario) repo: Repository<Usuario>) {
    super(new EntityCrudService(repo, ['nombres', 'apellidos', 'email', 'rol'], ['rol', 'activo']));
  }
  @Post() override create(@Body() body: UsuarioDto, @Req() req: RequestWithUser) { return super.create(body, req); }
  @Patch(':id') override update(@Param('id', ParseUUIDPipe) id: string, @Body() body: ActualizarUsuarioDto, @Req() req: RequestWithUser) { return super.update(id, body, req); }
}
