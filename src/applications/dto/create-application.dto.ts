import {
  IsString,
  IsOptional,
  IsEnum,
  IsInt,
  IsDateString,
  IsArray,
  IsUUID,
} from 'class-validator';
import { ApplicationStatus, WorkType } from '../../common/enums';

export class CreateApplicationDto {
  @IsString()
  jobTitle: string;

  @IsEnum(ApplicationStatus)
  @IsOptional()
  status?: ApplicationStatus;

  @IsEnum(WorkType)
  @IsOptional()
  workType?: WorkType;

  @IsInt()
  @IsOptional()
  salaryMin?: number;

  @IsInt()
  @IsOptional()
  salaryMax?: number;

  @IsDateString()
  @IsOptional()
  appliedDate?: string;

  @IsString()
  @IsOptional()
  jobUrl?: string;

  @IsString()
  @IsOptional()
  coverLetter?: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @IsUUID()
  companyId: string;
}
