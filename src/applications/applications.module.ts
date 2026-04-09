import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Application } from './entities/application.entity';
import { StatusHistory } from './entities/status-history.entity';
import { ApplicationsService } from './applications.service';
import { ApplicationsController } from './applications.controller';
import { Company } from '../companies/entities/company.entity';
import { Reminder } from '../reminders/entities/reminder.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Application, StatusHistory, Company, Reminder]),
  ],
  providers: [ApplicationsService],
  controllers: [ApplicationsController],
  exports: [ApplicationsService],
})
export class ApplicationsModule {}
