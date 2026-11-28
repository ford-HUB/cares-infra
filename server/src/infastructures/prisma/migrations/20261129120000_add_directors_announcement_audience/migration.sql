-- Directors can be addressed directly; they already see every published notice
-- in the portal, so this only changes who a notice is written for and its reach.
ALTER TYPE "AnnouncementAudience" ADD VALUE IF NOT EXISTS 'DIRECTORS';
