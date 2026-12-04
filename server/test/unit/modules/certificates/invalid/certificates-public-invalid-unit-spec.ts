import { NotFoundException } from '@nestjs/common';
import { asCase } from '../../../../config/test-case';
import { NUMBER, makeService } from '../certificates-public-support';

describe('certificates public · reject codes that do not match', () => {
  asCase('invalid', 'The certificate number alone, without the suffix').it('is not found and never queries', async () => {
    const { service, repository } = makeService();
    await expect(service.verify(NUMBER)).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.findByCertificateNumber).not.toHaveBeenCalled();
  });

  asCase('invalid', 'A real number with a guessed suffix').it('is not found', async () => {
    const { service } = makeService();
    await expect(service.verify('CERT-2026-000123-00000000')).rejects.toBeInstanceOf(NotFoundException);
  });

  asCase('invalid', 'A well-formed code for a number that was never issued').it('is not found', async () => {
    const { service } = makeService(null);
    await expect(service.verify('CERT-2026-999999-7F3A9C21')).rejects.toBeInstanceOf(NotFoundException);
  });

  asCase('invalid', 'Injection text instead of a code').it('is not found and never queries', async () => {
    const { service, repository } = makeService();
    await expect(service.verify("' OR '1'='1")).rejects.toBeInstanceOf(NotFoundException);
    expect(repository.findByCertificateNumber).not.toHaveBeenCalled();
  });

  asCase('invalid', 'A wrong suffix and an unknown number').it('give the same message', async () => {
    const wrongSuffix = makeService().service.verify('CERT-2026-000123-00000000');
    const unknown = makeService(null).service.verify('CERT-2026-999999-7F3A9C21');
    const [a, b] = await Promise.allSettled([wrongSuffix, unknown]);
    expect((a as PromiseRejectedResult).reason.message).toBe((b as PromiseRejectedResult).reason.message);
  });
});
