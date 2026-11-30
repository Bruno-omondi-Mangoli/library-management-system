import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BorrowStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { calculateFine } from './fine-calculator.js';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto.js';

const LOAN_PERIOD_DAYS = 14;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

// Which status changes are allowed from each status
const TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  [BorrowStatus.REQUESTED]: [BorrowStatus.APPROVED, BorrowStatus.CANCELLED],
  [BorrowStatus.APPROVED]: [BorrowStatus.BORROWED, BorrowStatus.CANCELLED],
  [BorrowStatus.BORROWED]: [BorrowStatus.RETURNED, BorrowStatus.OVERDUE],
  [BorrowStatus.OVERDUE]: [BorrowStatus.RETURNED],
  [BorrowStatus.RETURNED]: [],
  [BorrowStatus.CANCELLED]: [],
};

const OPEN_STATUSES: BorrowStatus[] = [
  BorrowStatus.REQUESTED,
  BorrowStatus.APPROVED,
  BorrowStatus.BORROWED,
  BorrowStatus.OVERDUE,
];

const userSelect = { select: { id: true, name: true, email: true } };

@Injectable()
export class BorrowRequestsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const book = await this.prisma.book.findUnique({ where: { id: dto.bookId } });
    if (!book) throw new NotFoundException(`Book ${dto.bookId} not found`);

    const open = await this.prisma.borrowRequest.findFirst({
      where: { userId, bookId: book.id, status: { in: OPEN_STATUSES } },
    });
    if (open) {
      throw new ConflictException('You already have an open request for this book');
    }

    // Snapshot the title and author so the record survives catalog changes
    return this.prisma.borrowRequest.create({
      data: {
        userId,
        bookId: book.id,
        bookTitle: book.title,
        bookAuthor: book.author,
      },
    });
  }

  findMine(userId: number) {
    return this.prisma.borrowRequest.findMany({
      where: { userId },
      orderBy: { requestDate: 'desc' },
    });
  }

  findAll(status?: BorrowStatus) {
    return this.prisma.borrowRequest.findMany({
      where: status ? { status } : {},
      include: { user: userSelect },
      orderBy: { requestDate: 'desc' },
    });
  }

  async findOne(id: number) {
    const request = await this.prisma.borrowRequest.findUnique({
      where: { id },
      include: { user: userSelect },
    });
    if (!request) throw new NotFoundException(`Borrow request ${id} not found`);
    return request;
  }

  async updateStatus(id: number, newStatus: BorrowStatus) {
    const request = await this.findOne(id);

    if (!TRANSITIONS[request.status].includes(newStatus)) {
      throw new BadRequestException(
        `A ${request.status} request cannot be changed to ${newStatus}`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const data: Prisma.BorrowRequestUncheckedUpdateInput = { status: newStatus };

      if (newStatus === BorrowStatus.APPROVED) {
        // Reserve a copy. The where clause makes this check-and-decrement atomic.
        if (request.bookId === null) {
          throw new BadRequestException('This book no longer exists in the catalog');
        }
        const reserved = await tx.book.updateMany({
          where: { id: request.bookId, availableCopies: { gt: 0 } },
          data: { availableCopies: { decrement: 1 } },
        });
        if (reserved.count === 0) {
          throw new ConflictException('No copies are available to approve this request');
        }
      }

      if (newStatus === BorrowStatus.BORROWED) {
        data.dueDate = new Date(Date.now() + LOAN_PERIOD_DAYS * MS_PER_DAY);
      }

      if (newStatus === BorrowStatus.RETURNED) {
        // The fine is always calculated here, from the stored due date and the server clock
        const returnDate = new Date();
        data.returnDate = returnDate;
        data.fineAmount = request.dueDate
          ? calculateFine(request.dueDate, returnDate)
          : 0;

        if (request.bookId !== null) {
          await tx.book.updateMany({
            where: { id: request.bookId },
            data: { availableCopies: { increment: 1 } },
          });
        }
      }

      if (
        newStatus === BorrowStatus.CANCELLED &&
        request.status === BorrowStatus.APPROVED &&
        request.bookId !== null
      ) {
        // The reserved copy goes back on the shelf
        await tx.book.updateMany({
          where: { id: request.bookId },
          data: { availableCopies: { increment: 1 } },
        });
      }

      return tx.borrowRequest.update({
        where: { id },
        data,
        include: { user: userSelect },
      });
    });
  }
}