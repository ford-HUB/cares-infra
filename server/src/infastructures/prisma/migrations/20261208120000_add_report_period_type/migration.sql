-- Annual reports are uploaded like monthly ones; existing rows are monthly.
CREATE TYPE "ReportPeriodType" AS ENUM ('MONTHLY', 'ANNUAL');

ALTER TABLE "MonthlyReport" ADD COLUMN "period_type" "ReportPeriodType" NOT NULL DEFAULT 'MONTHLY';

CREATE INDEX "MonthlyReport_period_type_idx" ON "MonthlyReport"("period_type");
