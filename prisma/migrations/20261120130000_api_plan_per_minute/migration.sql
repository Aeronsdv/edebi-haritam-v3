-- Planlara anlık (dakikalık) istek sınırı eklenir
ALTER TABLE "ApiPlan" ADD COLUMN "perMinuteLimit" INTEGER NOT NULL DEFAULT 60;

UPDATE "ApiPlan" SET "perMinuteLimit" = 30 WHERE "slug" = 'free';
UPDATE "ApiPlan" SET "perMinuteLimit" = 120 WHERE "slug" = 'pro';
UPDATE "ApiPlan" SET "perMinuteLimit" = 600 WHERE "slug" = 'kurumsal';
