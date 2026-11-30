import { Module } from '@nestjs/common';
import {
  AdminBookingsController,
  BookingsController,
} from './bookings.controller.js';
import { SpacesController } from './spaces.controller.js';
import { BookingsService } from './bookings.service.js';

@Module({
  controllers: [BookingsController, AdminBookingsController, SpacesController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}