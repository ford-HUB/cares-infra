import { Module } from '@nestjs/common';
import { StatisticsSiteController } from '../controllers/statistics-site-controller';
import { StatisticsRepository } from '../repositories/statistics-repository';
import { AnnualReportSiteService } from '../services/annual-report-site-service';
import { StatisticsSiteService } from '../services/statistics-site-service';

@Module({
  controllers: [StatisticsSiteController],
  providers: [
    StatisticsSiteService,
    AnnualReportSiteService,
    StatisticsRepository,
  ],
})
export class StatisticsSiteModule {}
