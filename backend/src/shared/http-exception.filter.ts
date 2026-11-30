import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus } from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const databaseError = exception as { code?: string; driverError?: { code?: string } };
    const databaseCode = databaseError?.driverError?.code || databaseError?.code;
    const databaseStatus = ['23505', '23P01'].includes(databaseCode || '') ? HttpStatus.CONFLICT
      : ['23503', '23514', '22P02'].includes(databaseCode || '') ? HttpStatus.BAD_REQUEST
        : undefined;
    const status = exception instanceof HttpException ? exception.getStatus() : databaseStatus || HttpStatus.INTERNAL_SERVER_ERROR;
    const detail = exception instanceof HttpException ? exception.getResponse()
      : databaseStatus ? 'La operación no cumple una restricción de datos' : 'Error interno del servidor';
    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: detail,
    });
  }
}
