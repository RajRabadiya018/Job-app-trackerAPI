import { IsEnum, IsString, IsOptional } from 'class-validator';
import { ApplicationStatus } from '../../common/enums';

export class ChangeStatusDto {
  @IsEnum(ApplicationStatus)
  status: ApplicationStatus;

  @IsString()
  @IsOptional()
  note?: string;
}
