import {
  Module,
  MiddlewareConsumer,
  NestModule,
  RequestMethod,
} from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { RequestLoggerMiddleware } from './shared/middlewares/logger';
import { JwtMiddleware } from './infastructures/jwt/jwt-middleware';
import { PrismaModule } from './infastructures/prisma/prisma-module';
import { RedisModule } from './infastructures/redis/redis-module';
import { MetricsModule } from './infastructures/metrics/metrics-module';
import { RequestMetricsMiddleware } from './infastructures/metrics/request-metrics-middleware';
import { AuthModule } from './modules/auth/modules/auth-module';
import { HealthController } from './health-controller';
import { S3Module } from './infastructures/s3/s3-module';
import { MicroservicesModule } from './infastructures/microservices/microservices-module';
import { XenditModule } from './infastructures/xendit/xendit-module';
import { InterestsModule } from './modules/interests/modules/interests-module';
import { ProfileModule } from './modules/profile/modules/profile-module';
import { SettingsModule } from './modules/settings/modules/settings-module';
import { EventsModule } from './modules/events/modules/events-module';
import { EventAttendanceModule } from './modules/event-attendance/modules/event-attendance-module';
import { EvaluationModule } from './modules/evaluation/modules/evaluation-module';
import { CertificateTemplatesModule } from './modules/certificate-templates/modules/certificate-templates-module';
import { CertificateDeploymentsModule } from './modules/certificate-deployments/modules/certificate-deployments-module';
import { CertificatesModule } from './modules/certificates/modules/certificates-module';
import { UsersModule } from './modules/users/modules/users-module';
import { AccessControlModule } from './modules/access-control/modules/access-control-module';
import { LoginActivityModule } from './modules/login-activity/modules/login-activity-module';
import { SessionsModule } from './modules/sessions/modules/sessions-module';
import { AuditLogsModule } from './modules/audit-logs/modules/audit-logs-module';
import { SecurityPolicyModule } from './modules/security-policy/modules/security-policy-module';
import { SupportTicketsModule } from './modules/support-tickets/modules/support-tickets-module';
import { UserRequestsModule } from './modules/user-requests/modules/user-requests-module';
import { AssistanceRequestsModule } from './modules/assistance-requests/modules/assistance-requests-module';
import { MonthlyReportsModule } from './modules/monthly-reports/modules/monthly-reports-module';
import { MailboxModule } from './modules/mailbox/modules/mailbox-module';
import { ChatModule } from './modules/chat/modules/chat-module';
import { AnnouncementsModule } from './modules/announcements/modules/announcements-module';
import { OverviewModule } from './modules/overview/modules/overview-module';
import { StatisticsModule } from './modules/statistics/modules/statistics-module';
import { ResidentialNeedsModule } from './modules/residential-needs/modules/residential-needs-module';
import { RankingsModule } from './modules/rankings/modules/rankings-module';
import { NotificationsModule } from './modules/notifications/modules/notifications-module';
import { DonationsModule } from './modules/donations/modules/donations-module';
import { PaymentsModule } from './modules/payments/modules/payments-module';
import { SystemServicesModule } from './modules/system-services/modules/system-services-module';
import { SystemPerformanceModule } from './modules/system-performance/modules/system-performance-module';
import { SystemDiagnosticsModule } from './modules/system-diagnostics/modules/system-diagnostics-module';
import { GatewaysModule } from './gateways/gateways-module';
import { SchedulersModule } from './schedulers/schedulers-module';
import { JwtModule } from './infastructures/jwt/jwt-module';
import { JwtAuthGuard } from './shared/guards/jwt-auth-guard';
import { RolesGuard } from './shared/guards/roles-guard';
import { PermissionsGuard } from './shared/guards/permissions-guard';
import { SessionGuard } from './shared/guards/session-guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    PrismaModule,
    JwtModule,
    RedisModule,
    MetricsModule,
    S3Module,
    MicroservicesModule,
    XenditModule,
    AuthModule,
    InterestsModule,
    ProfileModule,
    SettingsModule,
    EventsModule,
    EventAttendanceModule,
    EvaluationModule,
    CertificateTemplatesModule,
    CertificateDeploymentsModule,
    CertificatesModule,
    UsersModule,
    AccessControlModule,
    LoginActivityModule,
    SessionsModule,
    AuditLogsModule,
    SecurityPolicyModule,
    SupportTicketsModule,
    UserRequestsModule,
    AssistanceRequestsModule,
    MonthlyReportsModule,
    MailboxModule,
    ChatModule,
    AnnouncementsModule,
    OverviewModule,
    StatisticsModule,
    ResidentialNeedsModule,
    RankingsModule,
    GatewaysModule,
    NotificationsModule,
    DonationsModule,
    PaymentsModule,
    SchedulersModule,
    SystemServicesModule,
    SystemPerformanceModule,
    SystemDiagnosticsModule,
  ],
  controllers: [HealthController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      // After JwtAuthGuard: needs its decoded token.
      provide: APP_GUARD,
      useClass: SessionGuard,
    },
    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      // After RolesGuard: the role admits to the portal; Access Control rights gate actions.
      provide: APP_GUARD,
      useClass: PermissionsGuard,
    },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer
      .apply(RequestLoggerMiddleware, RequestMetricsMiddleware)
      .forRoutes({ path: '*path', method: RequestMethod.ALL });

    consumer
      .apply(JwtMiddleware)
      .exclude(
        { path: 'health', method: RequestMethod.GET },
        { path: 'v1/auth/*path', method: RequestMethod.ALL },
        { path: 'v1/interests', method: RequestMethod.GET },
        // Public certificate check; a stale portal token must not 401 it.
        {
          path: 'v1/certificate-verification/*path',
          method: RequestMethod.GET,
        },
        // OAuth redirect legs; authenticated by OAuth state.
        { path: 'v1/mailbox/google', method: RequestMethod.GET },
        { path: 'v1/mailbox/google/callback', method: RequestMethod.GET },
      )
      .forRoutes({ path: '*path', method: RequestMethod.ALL });
  }
}
