import { Controller, Get } from '@nestjs/common';
import { ZParam, ZSerialize } from 'nest-zod';
import { Public } from 'src/shared/decorators/public-decorator';
import { ResponseMessage } from 'src/shared/decorators/response-message-decorator';
import type { CertificateVerificationDto } from '../dto/certificates-public-dto';
import { CertificatesPublicService } from '../services/certificates-public-service';
import {
  CertificateVerificationCodeParamSchema,
  CertificateVerificationResponseSchema,
} from '../validators/certificates-public-validator';

/** Anyone holding a printed certificate can check it; no account needed. */
@Controller('v1/certificate-verification')
@Public()
export class CertificatesPublicController {
  constructor(
    private readonly certificatesService: CertificatesPublicService,
  ) {}

  @Get(':code')
  @ResponseMessage('Certificate verified')
  @ZSerialize(CertificateVerificationResponseSchema)
  async verify(
    @ZParam('code', CertificateVerificationCodeParamSchema) code: string,
  ): Promise<CertificateVerificationDto> {
    return this.certificatesService.verify(code);
  }
}
