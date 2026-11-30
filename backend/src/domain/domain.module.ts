import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../shared/roles.guard';
import { entities } from './entities';
import {
  ArrendatariosController, CatalogController, ContratosController, GarantiasController, InmueblesController,
  OficinasController, PagosController, PropietariosController, UsuariosController, VisitasController,
} from './domain.controller';

@Module({
  imports: [TypeOrmModule.forFeature(entities), AuthModule],
  controllers: [
    CatalogController, InmueblesController, PropietariosController, OficinasController, ArrendatariosController,
    ContratosController, PagosController, GarantiasController, VisitasController, UsuariosController,
  ],
  providers: [RolesGuard],
})
export class DomainModule {}
