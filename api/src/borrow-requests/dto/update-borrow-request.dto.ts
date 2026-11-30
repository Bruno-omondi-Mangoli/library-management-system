import { IsEnum } from 'class-validator';
import { BorrowStatus } from '@prisma/client';

// Only the status can be sent. A client-sent fineAmount is stripped by
// ValidationPipe({ whitelist: true }) and is always recomputed on the server.
export class UpdateBorrowRequestDto {
  @IsEnum(BorrowStatus)
  status!: BorrowStatus;
}