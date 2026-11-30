import { SetMetadata } from '@nestjs/common';
export const ROLES_KEY = 'roles';
export type Rol = 'admin' | 'agente' | 'arrendatario';
export const Roles = (...roles: Rol[]) => SetMetadata(ROLES_KEY, roles);
