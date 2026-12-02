-- CreateEnum
CREATE TYPE "booking_status" AS ENUM ('BOOKED', 'RESCHEDULED', 'CANCELLED');

-- CreateTable
CREATE TABLE "interview_bookings" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "cal_uid" TEXT NOT NULL,
    "starts_at" TIMESTAMPTZ(3) NOT NULL,
    "ends_at" TIMESTAMPTZ(3) NOT NULL,
    "status" "booking_status" NOT NULL DEFAULT 'BOOKED',
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "interview_bookings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "interview_bookings_times_check" CHECK ("ends_at" >= "starts_at")
);

-- CreateIndex
CREATE UNIQUE INDEX "interview_bookings_cal_uid_key" ON "interview_bookings"("cal_uid");

-- CreateIndex
CREATE INDEX "interview_bookings_application_id_starts_at_idx" ON "interview_bookings"("application_id", "starts_at");

-- AddForeignKey
ALTER TABLE "interview_bookings" ADD CONSTRAINT "interview_bookings_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;
