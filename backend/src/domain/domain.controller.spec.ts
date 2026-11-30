import { ForbiddenException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { Propietario } from './entities';
import { PropietariosController } from './domain.controller';

describe('CRUD role permissions', () => {
  it('rejects write access by an agent to read-only property records', () => {
    const controller = new PropietariosController({} as Repository<Propietario>);
    const request = { user: { rol: 'agente' } } as any;

    expect(() => controller.create({} as any, request)).toThrow(ForbiddenException);
  });
});
