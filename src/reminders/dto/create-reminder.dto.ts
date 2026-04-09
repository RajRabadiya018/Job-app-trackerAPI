import { IsString, IsOptional, IsDateString, IsUUID } from 'class-validator';

export class CreateReminderDto {
  @IsString()
  title: string;

  @IsDateString()
  remindAt: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsUUID()
  applicationId: string;
}
