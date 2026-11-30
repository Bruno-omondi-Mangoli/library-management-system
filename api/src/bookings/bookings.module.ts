import { Module } from '@nestjs/common';
import { BookingsController } from './bookings.controller.js';
import { SpacesController } from './spaces.controller.js';
import { BookingsService } from './bookings.service.js';

@Module({
  controllers: [BookingsController, SpacesController],
  providers: [BookingsService],
  exports: [BookingsService],
})
export class BookingsModule {}