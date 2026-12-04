import { Module } from '@nestjs/common';
import { CertificatesPublicController } from '../controllers/certificates-public-controller';
import { CertificatesPublicService } from '../services/certificates-public-service';
import { CertificatesCoreModule } from './certificates-core-module';

@Module({
  imports: [CertificatesCoreModule],
  controllers: [CertificatesPublicController],
  providers: [CertificatesPublicService],
})
export class CertificatesPublicModule {}
