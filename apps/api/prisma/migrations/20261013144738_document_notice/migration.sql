-- CreateTable
CREATE TABLE "Notice" (
    "documentId" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "summary" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Notice_pkey" PRIMARY KEY ("documentId")
);

-- CreateTable
CREATE TABLE "NoticeFact" (
    "id" TEXT NOT NULL,
    "documentId" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "page" INTEGER NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "NoticeFact_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "NoticeFact_documentId_idx" ON "NoticeFact"("documentId");

-- AddForeignKey
ALTER TABLE "Notice" ADD CONSTRAINT "Notice_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Document"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notice" ADD CONSTRAINT "Notice_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NoticeFact" ADD CONSTRAINT "NoticeFact_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "Notice"("documentId") ON DELETE CASCADE ON UPDATE CASCADE;
