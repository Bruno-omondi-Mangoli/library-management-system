import {
  Body,
  Controller,
  Get,
  Param,
  ParseEnumPipe,
  ParseIntPipe,
  Patch,
  Query,
  UseGuards,
} from '@nestjs/common';
import { BookingStatus, BorrowStatus } from '@prisma/client';
import { BorrowRequestsService } from '../borrow-requests/borrow-requests.service.js';
import { UpdateBorrowRequestDto } from '../borrow-requests/dto/update-borrow-request.dto.js';
import { BookingsService } from '../bookings/bookings.service.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { Roles } from '../auth/roles.decorator.js';

@Controller('admin')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('LIBRARIAN')
export class AdminController {
  constructor(
    private borrowRequestsService: BorrowRequestsService,
    private bookingsService: BookingsService,
  ) {}

  @Get('borrow-requests')
  findBorrowRequests(
    @Query('status', new ParseEnumPipe(BorrowStatus, { optional: true }))
    status?: BorrowStatus,
  ) {
    return this.borrowRequestsService.findAll(status);
  }

  @Patch('borrow-requests/:id')
  updateBorrowRequest(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateBorrowRequestDto,
  ) {
    return this.borrowRequestsService.updateStatus(id, dto.status);
  }

  @Get('bookings')
  findBookings(
    @Query('status', new ParseEnumPipe(BookingStatus, { optional: true }))
    status?: BookingStatus,
    @Query('date') date?: string,
  ) {
    return this.bookingsService.findAll(status, date);
  }

  @Patch('bookings/:id/cancel')
  cancelBooking(@Param('id', ParseIntPipe) id: number) {
    return this.bookingsService.cancel(id);
  }
}