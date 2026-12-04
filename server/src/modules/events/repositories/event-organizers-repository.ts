import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infastructures/prisma/prisma-service';

const CHILD_SELECT = {
  organizer_id: true,
  name: true,
} as const;

@Injectable()
export class EventOrganizersRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** Top-level entries with their sub items, both alphabetical. */
  async findTree() {
    return this.prisma.eventOrganizer.findMany({
      where: { parent_id: null },
      orderBy: { name: 'asc' },
      include: {
        children: { select: CHILD_SELECT, orderBy: { name: 'asc' } },
      },
    });
  }

  async findById(organizerId: string) {
    return this.prisma.eventOrganizer.findUnique({
      where: { organizer_id: organizerId },
    });
  }

  /** Case-insensitive, among siblings only. */
  async findSibling(name: string, parentId: string | null) {
    return this.prisma.eventOrganizer.findFirst({
      where: {
        parent_id: parentId,
        name: { equals: name, mode: 'insensitive' },
      },
    });
  }

  async create(name: string, parentId: string | null) {
    return this.prisma.eventOrganizer.create({
      data: { name, parent_id: parentId },
      include: {
        children: { select: CHILD_SELECT, orderBy: { name: 'asc' } },
      },
    });
  }

  /** Sub items go with their parent (cascade). */
  async delete(organizerId: string) {
    return this.prisma.eventOrganizer.delete({
      where: { organizer_id: organizerId },
    });
  }
}
