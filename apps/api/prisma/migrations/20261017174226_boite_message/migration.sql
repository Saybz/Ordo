-- CreateTable
CREATE TABLE "BoiteMessage" (
    "id" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "gmailMessageId" TEXT NOT NULL,
    "seenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BoiteMessage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BoiteMessage_ownerId_idx" ON "BoiteMessage"("ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "BoiteMessage_ownerId_gmailMessageId_key" ON "BoiteMessage"("ownerId", "gmailMessageId");

-- AddForeignKey
ALTER TABLE "BoiteMessage" ADD CONSTRAINT "BoiteMessage_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
