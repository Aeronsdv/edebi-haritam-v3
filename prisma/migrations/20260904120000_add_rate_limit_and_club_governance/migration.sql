-- AlterTable
ALTER TABLE "ClubJoinRequest" ADD COLUMN "criteriaSnapshot" TEXT;

-- CreateTable
CREATE TABLE "ClubPointLedger" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clubId" TEXT NOT NULL,
    "userId" TEXT,
    "source" TEXT NOT NULL,
    "points" REAL NOT NULL,
    "reason" TEXT NOT NULL,
    "sourceKey" TEXT,
    "metadata" TEXT,
    "isCancelled" BOOLEAN NOT NULL DEFAULT false,
    "cancelledAt" DATETIME,
    "cancelReason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClubPointLedger_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubPointLedger_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClubApplicationQuestion" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clubId" TEXT NOT NULL,
    "prompt" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "options" TEXT,
    "isRequired" BOOLEAN NOT NULL DEFAULT true,
    "order" INTEGER NOT NULL DEFAULT 0,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClubApplicationQuestion_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClubApplicationAnswer" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "requestId" TEXT NOT NULL,
    "questionId" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    CONSTRAINT "ClubApplicationAnswer_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "ClubJoinRequest" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubApplicationAnswer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "ClubApplicationQuestion" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClubInvitation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clubId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "targetUserId" TEXT,
    "type" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "maxUses" INTEGER,
    "usedCount" INTEGER NOT NULL DEFAULT 0,
    "expiresAt" DATETIME NOT NULL,
    "isRevoked" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClubInvitation_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubInvitation_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubInvitation_targetUserId_fkey" FOREIGN KEY ("targetUserId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClubGovernanceSettings" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clubId" TEXT NOT NULL,
    "activityWindowDays" INTEGER NOT NULL DEFAULT 30,
    "activityMinPoints" REAL NOT NULL DEFAULT 25,
    "minClubAgeDays" INTEGER NOT NULL DEFAULT 60,
    "gracePeriodDays" INTEGER NOT NULL DEFAULT 14,
    "petitionRatio" REAL NOT NULL DEFAULT 0.2,
    "petitionMinMembers" INTEGER NOT NULL DEFAULT 3,
    "petitionMaxMembers" INTEGER NOT NULL DEFAULT 10,
    "confidenceVoteHours" INTEGER NOT NULL DEFAULT 72,
    "confidenceQuorum" REAL NOT NULL DEFAULT 0.25,
    "nominationDays" INTEGER NOT NULL DEFAULT 2,
    "votingDays" INTEGER NOT NULL DEFAULT 5,
    "autoHandoverEnabled" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ClubGovernanceSettings_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClubGovernanceCase" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clubId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'OPEN_WARNING',
    "reason" TEXT NOT NULL,
    "warningSentAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "deadlineAt" DATETIME NOT NULL,
    "resolvedAt" DATETIME,
    "summary" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClubGovernanceCase_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClubElectionPetition" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "caseId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reason" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClubElectionPetition_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "ClubGovernanceCase" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubElectionPetition_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClubElection" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clubId" TEXT NOT NULL,
    "caseId" TEXT,
    "isConfidenceVote" BOOLEAN NOT NULL DEFAULT false,
    "targetUserId" TEXT,
    "stage" TEXT NOT NULL DEFAULT 'NOMINATION',
    "nominationEndsAt" DATETIME,
    "votingEndsAt" DATETIME NOT NULL,
    "winnerId" TEXT,
    "resultSummary" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClubElection_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubElection_caseId_fkey" FOREIGN KEY ("caseId") REFERENCES "ClubGovernanceCase" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClubElectionCandidate" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "electionId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "statement" TEXT,
    "nominatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClubElectionCandidate_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "ClubElection" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubElectionCandidate_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClubElectionVote" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "electionId" TEXT NOT NULL,
    "voterId" TEXT NOT NULL,
    "candidateId" TEXT,
    "isYes" BOOLEAN,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ClubElectionVote_electionId_fkey" FOREIGN KEY ("electionId") REFERENCES "ClubElection" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubElectionVote_voterId_fkey" FOREIGN KEY ("voterId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubElectionVote_candidateId_fkey" FOREIGN KEY ("candidateId") REFERENCES "ClubElectionCandidate" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClubPresidentTerm" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clubId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "startedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" DATETIME,
    "transitionReason" TEXT NOT NULL,
    CONSTRAINT "ClubPresidentTerm_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubPresidentTerm_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClubSubmission" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "category" TEXT,
    "status" TEXT NOT NULL DEFAULT 'SUBMITTED',
    "consentGiven" BOOLEAN NOT NULL DEFAULT true,
    "editorialNotes" TEXT,
    "approvalDeadline" DATETIME,
    "submittedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" DATETIME,
    "reviewedById" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ClubSubmission_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "ClubEvent" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubSubmission_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubSubmission_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ClubSubmissionRevision" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "submissionId" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "requestedNote" TEXT NOT NULL,
    "authorResponse" TEXT,
    "revisedContent" TEXT,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" DATETIME,
    CONSTRAINT "ClubSubmissionRevision_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "ClubSubmission" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubSubmissionRevision_requestedById_fkey" FOREIGN KEY ("requestedById") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Club" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "logo" TEXT,
    "cover" TEXT,
    "category" TEXT,
    "rules" TEXT,
    "capacity" INTEGER NOT NULL DEFAULT 50,
    "privacy" TEXT NOT NULL DEFAULT 'acik',
    "admissionMode" TEXT NOT NULL DEFAULT 'DIRECT_JOIN',
    "admissionCriteria" TEXT,
    "points" REAL NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "ownerId" TEXT NOT NULL,
    "vicePresidentId" TEXT,
    "lastActivityCheckAt" DATETIME,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Club_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Club_vicePresidentId_fkey" FOREIGN KEY ("vicePresidentId") REFERENCES "User" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_Club" ("capacity", "category", "cover", "createdAt", "description", "id", "isActive", "logo", "name", "ownerId", "points", "privacy", "rules", "slug", "updatedAt", "vicePresidentId") SELECT "capacity", "category", "cover", "createdAt", "description", "id", "isActive", "logo", "name", "ownerId", "points", "privacy", "rules", "slug", "updatedAt", "vicePresidentId" FROM "Club";
DROP TABLE "Club";
ALTER TABLE "new_Club" RENAME TO "Club";
CREATE UNIQUE INDEX "Club_name_key" ON "Club"("name");
CREATE UNIQUE INDEX "Club_slug_key" ON "Club"("slug");
CREATE INDEX "Club_slug_idx" ON "Club"("slug");
CREATE INDEX "Club_ownerId_idx" ON "Club"("ownerId");
CREATE INDEX "Club_isActive_idx" ON "Club"("isActive");
CREATE TABLE "new_ClubEvent" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clubId" TEXT NOT NULL,
    "creatorId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "type" TEXT NOT NULL DEFAULT 'Okuma Kulübü',
    "startsAt" DATETIME NOT NULL,
    "endsAt" DATETIME,
    "locationType" TEXT NOT NULL DEFAULT 'online',
    "location" TEXT,
    "capacity" INTEGER,
    "isSubmissionCall" BOOLEAN NOT NULL DEFAULT false,
    "submissionDeadline" DATETIME,
    "submissionGuidelines" TEXT,
    "consentText" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ClubEvent_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubEvent_creatorId_fkey" FOREIGN KEY ("creatorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ClubEvent" ("capacity", "clubId", "createdAt", "creatorId", "description", "endsAt", "id", "location", "locationType", "startsAt", "title", "type", "updatedAt") SELECT "capacity", "clubId", "createdAt", "creatorId", "description", "endsAt", "id", "location", "locationType", "startsAt", "title", "type", "updatedAt" FROM "ClubEvent";
DROP TABLE "ClubEvent";
ALTER TABLE "new_ClubEvent" RENAME TO "ClubEvent";
CREATE INDEX "ClubEvent_clubId_idx" ON "ClubEvent"("clubId");
CREATE INDEX "ClubEvent_creatorId_idx" ON "ClubEvent"("creatorId");
CREATE INDEX "ClubEvent_startsAt_idx" ON "ClubEvent"("startsAt");
CREATE TABLE "new_ClubEventParticipant" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "eventId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "joinedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userPointsAwarded" INTEGER NOT NULL DEFAULT 0,
    "clubPointsAwarded" REAL NOT NULL DEFAULT 0,
    "hasAttended" BOOLEAN NOT NULL DEFAULT false,
    "attendedAt" DATETIME,
    CONSTRAINT "ClubEventParticipant_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "ClubEvent" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubEventParticipant_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ClubEventParticipant" ("clubPointsAwarded", "eventId", "id", "joinedAt", "userId", "userPointsAwarded") SELECT "clubPointsAwarded", "eventId", "id", "joinedAt", "userId", "userPointsAwarded" FROM "ClubEventParticipant";
DROP TABLE "ClubEventParticipant";
ALTER TABLE "new_ClubEventParticipant" RENAME TO "ClubEventParticipant";
CREATE INDEX "ClubEventParticipant_eventId_idx" ON "ClubEventParticipant"("eventId");
CREATE INDEX "ClubEventParticipant_userId_idx" ON "ClubEventParticipant"("userId");
CREATE UNIQUE INDEX "ClubEventParticipant_eventId_userId_key" ON "ClubEventParticipant"("eventId", "userId");
CREATE TABLE "new_ClubLibraryWork" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "clubId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "reviewedSubject" TEXT,
    "isAnthology" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ClubLibraryWork_clubId_fkey" FOREIGN KEY ("clubId") REFERENCES "Club" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubLibraryWork_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_ClubLibraryWork" ("authorId", "category", "clubId", "createdAt", "description", "id", "reviewedSubject", "title", "updatedAt") SELECT "authorId", "category", "clubId", "createdAt", "description", "id", "reviewedSubject", "title", "updatedAt" FROM "ClubLibraryWork";
DROP TABLE "ClubLibraryWork";
ALTER TABLE "new_ClubLibraryWork" RENAME TO "ClubLibraryWork";
CREATE INDEX "ClubLibraryWork_clubId_category_idx" ON "ClubLibraryWork"("clubId", "category");
CREATE INDEX "ClubLibraryWork_authorId_idx" ON "ClubLibraryWork"("authorId");
CREATE INDEX "ClubLibraryWork_createdAt_idx" ON "ClubLibraryWork"("createdAt");
CREATE TABLE "new_ClubLibraryEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "workId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "content" TEXT NOT NULL,
    "season" INTEGER,
    "episode" INTEGER,
    "pageNumber" INTEGER,
    "fileUrl" TEXT,
    "fileName" TEXT,
    "fileType" TEXT,
    "fileSize" INTEGER,
    "views" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'PUBLISHED',
    "publishedAt" DATETIME,
    "submissionId" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "ClubLibraryEntry_workId_fkey" FOREIGN KEY ("workId") REFERENCES "ClubLibraryWork" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubLibraryEntry_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "ClubLibraryEntry_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "ClubSubmission" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_ClubLibraryEntry" ("authorId", "content", "createdAt", "description", "episode", "fileName", "fileSize", "fileType", "fileUrl", "id", "pageNumber", "publishedAt", "season", "status", "title", "updatedAt", "views", "workId") SELECT "authorId", "content", "createdAt", "description", "episode", "fileName", "fileSize", "fileType", "fileUrl", "id", "pageNumber", "publishedAt", "season", "status", "title", "updatedAt", "views", "workId" FROM "ClubLibraryEntry";
DROP TABLE "ClubLibraryEntry";
ALTER TABLE "new_ClubLibraryEntry" RENAME TO "ClubLibraryEntry";
CREATE UNIQUE INDEX "ClubLibraryEntry_submissionId_key" ON "ClubLibraryEntry"("submissionId");
CREATE INDEX "ClubLibraryEntry_workId_idx" ON "ClubLibraryEntry"("workId");
CREATE INDEX "ClubLibraryEntry_authorId_idx" ON "ClubLibraryEntry"("authorId");
CREATE INDEX "ClubLibraryEntry_status_publishedAt_idx" ON "ClubLibraryEntry"("status", "publishedAt");
CREATE INDEX "ClubLibraryEntry_createdAt_idx" ON "ClubLibraryEntry"("createdAt");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "ClubPointLedger_sourceKey_key" ON "ClubPointLedger"("sourceKey");

-- CreateIndex
CREATE INDEX "ClubPointLedger_clubId_createdAt_idx" ON "ClubPointLedger"("clubId", "createdAt");

-- CreateIndex
CREATE INDEX "ClubPointLedger_userId_clubId_idx" ON "ClubPointLedger"("userId", "clubId");

-- CreateIndex
CREATE INDEX "ClubPointLedger_sourceKey_idx" ON "ClubPointLedger"("sourceKey");

-- CreateIndex
CREATE INDEX "ClubApplicationQuestion_clubId_order_idx" ON "ClubApplicationQuestion"("clubId", "order");

-- CreateIndex
CREATE INDEX "ClubApplicationAnswer_requestId_idx" ON "ClubApplicationAnswer"("requestId");

-- CreateIndex
CREATE INDEX "ClubApplicationAnswer_questionId_idx" ON "ClubApplicationAnswer"("questionId");

-- CreateIndex
CREATE UNIQUE INDEX "ClubInvitation_tokenHash_key" ON "ClubInvitation"("tokenHash");

-- CreateIndex
CREATE INDEX "ClubInvitation_clubId_idx" ON "ClubInvitation"("clubId");

-- CreateIndex
CREATE INDEX "ClubInvitation_targetUserId_idx" ON "ClubInvitation"("targetUserId");

-- CreateIndex
CREATE UNIQUE INDEX "ClubGovernanceSettings_clubId_key" ON "ClubGovernanceSettings"("clubId");

-- CreateIndex
CREATE INDEX "ClubGovernanceCase_clubId_status_idx" ON "ClubGovernanceCase"("clubId", "status");

-- CreateIndex
CREATE INDEX "ClubElectionPetition_caseId_idx" ON "ClubElectionPetition"("caseId");

-- CreateIndex
CREATE UNIQUE INDEX "ClubElectionPetition_caseId_userId_key" ON "ClubElectionPetition"("caseId", "userId");

-- CreateIndex
CREATE INDEX "ClubElection_clubId_stage_idx" ON "ClubElection"("clubId", "stage");

-- CreateIndex
CREATE UNIQUE INDEX "ClubElection_caseId_isConfidenceVote_key" ON "ClubElection"("caseId", "isConfidenceVote");

-- CreateIndex
CREATE UNIQUE INDEX "ClubElectionCandidate_electionId_userId_key" ON "ClubElectionCandidate"("electionId", "userId");

-- CreateIndex
CREATE UNIQUE INDEX "ClubElectionVote_electionId_voterId_key" ON "ClubElectionVote"("electionId", "voterId");

-- CreateIndex
CREATE INDEX "ClubPresidentTerm_clubId_userId_idx" ON "ClubPresidentTerm"("clubId", "userId");

-- CreateIndex
CREATE INDEX "ClubSubmission_eventId_status_idx" ON "ClubSubmission"("eventId", "status");

-- CreateIndex
CREATE INDEX "ClubSubmission_userId_idx" ON "ClubSubmission"("userId");

-- CreateIndex
CREATE INDEX "ClubSubmissionRevision_submissionId_idx" ON "ClubSubmissionRevision"("submissionId");
