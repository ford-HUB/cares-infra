import { Controller, Get } from '@nestjs/common';
import { ZQuery, ZSerialize } from 'nest-zod';
import {
  PermissionKey,
  RoleType,
} from 'src/infastructures/prisma/common/client';
import { PORTAL_ROLE_TYPES } from 'src/shared/constants/portal-role-types';
import { CurrentUser } from 'src/shared/decorators/current-user-decorator';
import { ResponseMessage } from 'src/shared/decorators/response-message-decorator';
import { RequirePermission } from 'src/shared/decorators/require-permission-decorator';
import { Roles } from 'src/shared/decorators/roles-decorator';
import type { JwtPayload } from 'src/shared/types/jwt-payload';
import type {
  StatisticsQueryDto,
  StatisticsResponseDto,
} from '../dto/statistics-site-dto';
import type {
  AnnualReportQueryDto,
  AnnualReportResponseDto,
} from '../dto/annual-report-site-dto';
import { AnnualReportSiteService } from '../services/annual-report-site-service';
import { StatisticsSiteService } from '../services/statistics-site-service';
import {
  AnnualReportQuerySchema,
  AnnualReportResponseSchema,
} from '../validators/annual-report-site-validator';
import {
  StatisticsQuerySchema,
  StatisticsResponseSchema,
} from '../validators/statistics-site-validator';

/** Coordinators are scoped to their college; admin and director can pick one. */
@Controller('v1/statistics')
@Roles(...PORTAL_ROLE_TYPES)
export class StatisticsSiteController {
  constructor(
    private readonly statisticsSiteService: StatisticsSiteService,
    private readonly annualReportSiteService: AnnualReportSiteService,
  ) {}

  /** Generated on demand; never enters the report approval queue. */
  @Get('annual')
  @Roles(RoleType.DIRECTOR, RoleType.COORDINATOR)
  @RequirePermission(PermissionKey.REPORTS_VIEW)
  @ResponseMessage('Annual report')
  @ZSerialize(AnnualReportResponseSchema)
  async getAnnualReport(
    @CurrentUser() caller: JwtPayload,
    @ZQuery(AnnualReportQuerySchema) query: AnnualReportQueryDto,
  ): Promise<AnnualReportResponseDto> {
    return this.annualReportSiteService.getAnnualReport(
      caller.sub,
      caller.role_type,
      query,
    );
  }

  @Get()
  @ResponseMessage('Statistics')
  @ZSerialize(StatisticsResponseSchema)
  async getStatistics(
    @CurrentUser() caller: JwtPayload,
    @ZQuery(StatisticsQuerySchema) query: StatisticsQueryDto,
  ): Promise<StatisticsResponseDto> {
    return this.statisticsSiteService.getStatistics(
      caller.sub,
      caller.role_type,
      query,
    );
  }
}
