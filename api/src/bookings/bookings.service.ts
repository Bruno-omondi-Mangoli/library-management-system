import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { BookingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';

@Injectable()
export class BookingsService {
  constructor(private prisma: PrismaService) {}

  findSpaces() {
    return this.prisma.space.findMany({ orderBy: { id: 'asc' } });
  }

  async create(userId: number, dto: CreateBookingDto) {
    this.assertRealDate(dto.date);

    // One day of slack so a user's "today" is never rejected by the server's timezone
    const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    if (dto.date < yesterday) {
      throw new BadRequestException('You cannot book a date in the past');
    }
    if (dto.endTime <= dto.startTime) {
      throw new BadRequestException('endTime must be after startTime');
    }

    const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space) throw new NotFoundException(`Space ${dto.spaceId} not found`);

    // Overlap: an existing booking starts before the new one ends
    // AND ends after the new one starts.
    const conflict = await this.prisma.booking.findFirst({
      where: {
        spaceId: dto.spaceId,
        date: dto.date,
        status: BookingStatus.CONFIRMED,
        startTime: { lt: dto.endTime },
        endTime: { gt: dto.startTime },
      },
    });

    if (conflict) {
      throw new ConflictException('This space is already booked for that time');
    }

    return this.prisma.booking.create({
      data: {
        userId,
        spaceId: dto.spaceId,
        date: dto.date,
        startTime: dto.startTime,
        endTime: dto.endTime,
      },
      include: { space: true },
    });
  }

  findMine(userId: number) {
    return this.prisma.booking.findMany({
      where: { userId },
      include: { space: true },
      orderBy: [{ date: 'desc' }, { startTime: 'desc' }],
    });
  }

  findAll(status?: BookingStatus, date?: string) {
    const where: Prisma.BookingWhereInput = {};
    if (status) where.status = status;
    if (date) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        throw new BadRequestException('date must be in YYYY-MM-DD format');
      }
      where.date = date;
    }

    return this.prisma.booking.findMany({
      where,
      include: {
        space: true,
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }

  async cancel(id: number) {
    const booking = await this.prisma.booking.findUnique({ where: { id } });
    if (!booking) throw new NotFoundException(`Booking ${id} not found`);
    if (booking.status !== BookingStatus.CONFIRMED) {
      throw new ConflictException('Only a confirmed booking can be cancelled');
    }

    return this.prisma.booking.update({
      where: { id },
      data: { status: BookingStatus.CANCELLED },
      include: { space: true },
    });
  }

  private assertRealDate(date: string) {
    const parsed = new Date(`${date}T00:00:00Z`);
    if (
      Number.isNaN(parsed.getTime()) ||
      parsed.toISOString().slice(0, 10) !== date
    ) {
      throw new BadRequestException('date is not a real calendar date');
    }
  }
}