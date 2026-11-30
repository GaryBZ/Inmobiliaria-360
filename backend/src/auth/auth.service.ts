import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { compare } from 'bcryptjs';
import { Repository } from 'typeorm';
import { Usuario } from '../domain/entities';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(Usuario) private readonly users: Repository<Usuario>,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login(email: string, password: string) {
    const user = await this.users.createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('LOWER(user.email) = LOWER(:email)', { email })
      .andWhere('user.activo = true')
      .getOne();
    if (!user || !(await compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Correo o contraseña incorrectos');
    }
    const { passwordHash, ...safeUser } = user;
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      rol: user.rol,
      arrendatarioId: user.arrendatarioId,
    }, { expiresIn: this.config.get('JWT_EXPIRES_IN', '8h') });
    return { accessToken, user: safeUser };
  }
}
