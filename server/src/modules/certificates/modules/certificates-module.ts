import { Module } from '@nestjs/common';
import { CertificatesMobileModule } from './certificates-mobile-module';
import { CertificatesPublicModule } from './certificates-public-module';
import { CertificatesSiteModule } from './certificates-site-module';

@Module({
  imports: [
    CertificatesMobileModule,
    CertificatesSiteModule,
    CertificatesPublicModule,
  ],
})
export class CertificatesModule {}
