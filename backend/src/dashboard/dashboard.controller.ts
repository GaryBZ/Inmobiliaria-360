import { Controller, Get, UseGuards, ForbiddenException, Req } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Request } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuthUser } from '../domain/domain.service';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}
  @Get()
  get(@Req() req: Request & { user: AuthUser }) {
    if (!['admin', 'agente'].includes(req.user.rol)) throw new ForbiddenException();
    return this.dashboard.get();
  }
}
