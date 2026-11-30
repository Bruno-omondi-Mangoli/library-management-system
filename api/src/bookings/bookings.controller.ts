import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { BookingStatus } from '@prisma/client';
import { BookingsService } from './bookings.service.js';
import { CreateBookingDto } from './dto/create-booking.dto.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';

@Controller('bookings')
export class BookingsController {
  constructor(private bookingsService: BookingsService) {}

  // Runs the server-side conflict check before saving
  @Post()
  @UseGuards(JwtAuthGuard)
  create(
    @Req() req: { user: { userId: number } },
    @Body() dto: CreateBookingDto,
  ) {
    return this.bookingsService.create(req.user.userId, dto);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  findMine(@Req() req: { user: { userId: number } }) {
    return this.bookingsService.findMine(req.user.userId);
  }
}

// Admin namespace: every route in this class is restricted to librarians
@Controller('admin/bookings')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('LIBRARIAN')
export class AdminBookingsController {
  constructor(private bookingsService: BookingsService) {}

  // GET /admin/bookings?status=CONFIRMED&date=2026-12-15
  @Get()
  findAll(
    @Query('status', new ParseEnumPipe(BookingStatus, { optional: true }))
    status?: BookingStatus,
    @Query('date') date?: string,
  ) {
    return this.bookingsService.findAll(status, date);
  }

  // PATCH /admin/bookings/:id/cancel
  @Patch(':id/cancel')
  cancel(@Param('id', ParseIntPipe) id: number) {
    return this.bookingsService.cancel(id);
  }
}