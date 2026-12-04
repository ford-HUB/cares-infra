-- Organizer pick list for the event form. Parents may hold sub items; deleting a
-- parent removes its sub items. Events store the chosen text, not a foreign key.
CREATE TABLE "EventOrganizer" (
    "organizer_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "parent_id" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EventOrganizer_pkey" PRIMARY KEY ("organizer_id")
);

CREATE INDEX "EventOrganizer_parent_id_idx" ON "EventOrganizer"("parent_id");

ALTER TABLE "EventOrganizer" ADD CONSTRAINT "EventOrganizer_parent_id_fkey" FOREIGN KEY ("parent_id") REFERENCES "EventOrganizer"("organizer_id") ON DELETE CASCADE ON UPDATE CASCADE;
