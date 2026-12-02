-- CreateTable
CREATE TABLE "interview_scores" (
    "id" UUID NOT NULL,
    "question_set_id" UUID NOT NULL,
    "question_index" INTEGER NOT NULL,
    "rating" SMALLINT NOT NULL,
    "note" TEXT,
    "author_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "interview_scores_pkey" PRIMARY KEY ("id"),
    -- The app offers four levels; the database refuses anything else.
    CONSTRAINT "interview_scores_rating_check" CHECK ("rating" BETWEEN 1 AND 4),
    CONSTRAINT "interview_scores_question_index_check" CHECK ("question_index" >= 0)
);

-- CreateIndex
CREATE UNIQUE INDEX "interview_scores_question_set_id_question_index_key" ON "interview_scores"("question_set_id", "question_index");

-- CreateIndex
CREATE INDEX "interview_scores_author_id_idx" ON "interview_scores"("author_id");

-- AddForeignKey
ALTER TABLE "interview_scores" ADD CONSTRAINT "interview_scores_question_set_id_fkey" FOREIGN KEY ("question_set_id") REFERENCES "interview_question_sets"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "interview_scores" ADD CONSTRAINT "interview_scores_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
