import { BadRequestException, Controller, Get, Query, Param, Req, UseGuards, ForbiddenException, Res, ParseUUIDPipe } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsDateString, IsIn, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { Workbook } from 'exceljs';
import { Request, Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser } from '../domain/domain.service';
import { ReportsService } from './reports.service';

class ReportQueryDto {
  @IsOptional() @IsDateString() desde?: string;
  @IsOptional() @IsDateString() hasta?: string;
  @IsOptional() @IsUUID() arrendatarioId?: string;
  @IsOptional() @IsUUID() inmuebleId?: string;
  @IsOptional() @IsString() ciudad?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) precioMin?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) precioMax?: number;
}
class ExportQueryDto extends ReportQueryDto {
  @IsIn([
    'contratos', 'pagos', 'ingresos', 'casas', 'alquilados', 'vencimientos',
    'mora', 'historial', 'oficinas', 'pendientes', 'ocupacion', 'garantias',
    'estado-cuenta',
  ]) tipo: string;
  @IsOptional() @IsIn(['csv', 'xlsx']) formato = 'csv';
}
class HouseReportQueryDto {
  @IsOptional() @IsString() ciudad?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) precioMin?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) precioMax?: number;
}

@ApiTags('reportes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reportes')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}
  @Get('casas-disponibles')
  casas(@Query() query: HouseReportQueryDto, @Req() req: Request & { user: AuthUser }) {
    this.authorize(req);
    return this.reports.casas(query.ciudad, query.precioMin, query.precioMax);
  }
  @Get('inmuebles-alquilados') alquilados(@Req() req: Request & { user: AuthUser }) { this.authorize(req); return this.reports.alquilados(); }
  @Get('contratos-proximos') proximos(@Req() req: Request & { user: AuthUser }) { this.authorize(req); return this.reports.contratosProximos(); }
  @Get('arrendatarios-mora') mora(@Req() req: Request & { user: AuthUser }) { this.authorize(req); return this.reports.arrendatariosMora(); }
  @Get('ingresos') ingresos(@Query() query: ReportQueryDto, @Req() req: Request & { user: AuthUser }) { this.authorize(req); return this.reports.ingresos(query); }
  @Get('historial-inmueble/:inmuebleId') historial(@Param('inmuebleId', ParseUUIDPipe) id: string, @Req() req: Request & { user: AuthUser }) { this.authorize(req); return this.reports.historial(id); }
  @Get('oficinas-contratos') oficinas(@Req() req: Request & { user: AuthUser }) { this.authorize(req); return this.reports.oficinasContratos(); }
  @Get('pagos-pendientes') pendientes(@Query() query: ReportQueryDto, @Req() req: Request & { user: AuthUser }) { this.authorize(req); return this.reports.pagosPendientes(query.arrendatarioId); }
  @Get('ocupacion') ocupacion(@Query() query: ReportQueryDto, @Req() req: Request & { user: AuthUser }) { this.authorize(req); return this.reports.ocupacion(query); }
  @Get('garantias-pendientes') garantias(@Req() req: Request & { user: AuthUser }) { this.authorizeAdmin(req); return this.reports.garantiasPendientes(); }
  @Get('estado-cuenta')
  estadoCuenta(@Query() query: ReportQueryDto, @Req() req: Request & { user: AuthUser }) {
    this.authorize(req);
    if (!query.arrendatarioId) throw new BadRequestException('Se requiere el ID del arrendatario');
    return this.reports.estadoCuenta(query.arrendatarioId);
  }
  @Get('exportar')
  async exportar(@Query() query: ExportQueryDto, @Req() req: Request & { user: AuthUser }, @Res() res: Response) {
    this.authorize(req);
    if (query.tipo === 'garantias') this.authorizeAdmin(req);
    const rows = await this.reports.exportar(query);
    const headers = rows[0] ? Object.keys(rows[0]) : [];
    if (query.formato === 'xlsx') {
      const workbook = new Workbook();
      const sheet = workbook.addWorksheet(query.tipo);
      sheet.addRow(headers);
      for (const row of rows) sheet.addRow(headers.map(key => row[key] ?? ''));
      sheet.getRow(1).font = { bold: true };
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', `attachment; filename="${query.tipo}.xlsx"`);
      res.send(Buffer.from(await workbook.xlsx.writeBuffer()));
    } else {
      const csv = [headers.join(','), ...rows.map(row => headers.map(key => {
        const value = row[key] ?? '';
        const safe = typeof value === 'string' && /^[=+\-@]/.test(value) ? `'${value}` : value;
        return JSON.stringify(safe);
      }).join(','))].join('\r\n');
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${query.tipo}.csv"`);
      res.send(`\uFEFF${csv}`);
    }
  }
  private authorize(req?: { user: AuthUser }) {
    if (!req || !['admin', 'agente'].includes(req.user.rol)) throw new ForbiddenException('Solo administradores y agentes pueden consultar reportes');
  }
  private authorizeAdmin(req?: { user: AuthUser }) {
    if (!req || req.user.rol !== 'admin') throw new ForbiddenException('Solo administradores pueden consultar garantías');
  }
}
