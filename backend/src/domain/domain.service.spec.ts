import { BadRequestException } from '@nestjs/common';
import { PagoService } from './domain.service';
import { Abono, Pago } from './entities';

describe('PagoService.abonar', () => {
  const payment = (): Pago => ({
    id: 'payment-id',
    valorMensual: '100.00',
    valorPagado: '20.00',
    saldoPendiente: '80.00',
    estado: 'parcial',
    fechaPago: null,
    metodoPago: null,
    comprobante: null,
    observaciones: null,
  } as Pago);

  function serviceFor(record: Pago) {
    const manager = {
      findOne: jest.fn().mockResolvedValue(record),
      save: jest.fn(async (...args: any[]) => args.length === 1 ? args[0] : args[1]),
      create: jest.fn((_entity: unknown, values: unknown) => values),
    };
    const dataSource = { transaction: (callback: (manager: any) => unknown) => callback(manager) };
    const service = new PagoService({} as any, dataSource as any);
    return { service, manager };
  }

  it('rechaza un abono mayor al saldo y no modifica registros', async () => {
    const { service, manager } = serviceFor(payment());
    await expect(service.abonar('payment-id', { valor: 80.01 })).rejects.toBeInstanceOf(BadRequestException);
    expect(manager.save).not.toHaveBeenCalled();
  });

  it('persiste un abono parcial y actualiza la obligación en la misma transacción', async () => {
    const record = payment();
    const { service, manager } = serviceFor(record);
    const result = await service.abonar('payment-id', { valor: 30, metodoPago: 'transferencia' });
    expect(result).toMatchObject({ valorPagado: '50.00', saldoPendiente: '50.00', estado: 'parcial' });
    expect(manager.save).toHaveBeenNthCalledWith(2, Abono, expect.objectContaining({ pagoId: 'payment-id', valor: '30.00' }));
  });
});
