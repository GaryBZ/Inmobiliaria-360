import { IsIn, IsInt, IsNumber, IsOptional, IsString, IsUUID, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class PaginationDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) limit = 20;
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() sortBy = 'createdAt';
  @IsOptional() @IsIn(['ASC', 'DESC']) sortOrder: 'ASC' | 'DESC' = 'DESC';
  @IsOptional() @IsString() ciudad?: string;
  @IsOptional() @IsString() tipo?: string;
  @IsOptional() @IsString() estado?: string;
  @IsOptional() @IsString() modalidad?: string;
  @IsOptional() @IsUUID() oficinaId?: string;
  @IsOptional() @IsUUID() arrendatarioId?: string;
  @IsOptional() @IsUUID() contratoId?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) precioMin?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) precioMax?: number;
  @IsOptional() @IsString() desde?: string;
  @IsOptional() @IsString() hasta?: string;
}
