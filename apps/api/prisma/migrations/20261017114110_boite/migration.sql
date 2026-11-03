-- CreateTable
CREATE TABLE "Boite" (
    "ownerId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "refreshTokenCipher" TEXT NOT NULL,
    "connectedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Boite_pkey" PRIMARY KEY ("ownerId")
);

-- AddForeignKey
ALTER TABLE "Boite" ADD CONSTRAINT "Boite_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
