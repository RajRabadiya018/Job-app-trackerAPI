import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reminder } from './entities/reminder.entity';
import { CreateReminderDto } from './dto/create-reminder.dto';
import { UpdateReminderDto } from './dto/update-reminder.dto';
import { User } from '../users/entities/user.entity';
import { Application } from '../applications/entities/application.entity';

@Injectable()
export class RemindersService {
  constructor(
    @InjectRepository(Reminder)
    private readonly remindersRepository: Repository<Reminder>,
    @InjectRepository(Application)
    private readonly applicationsRepository: Repository<Application>,
  ) {}

  async findUpcoming(user: User): Promise<Reminder[]> {
    return this.remindersRepository.find({
      where: { user: { id: user.id }, sent: false },
      relations: ['application'],
      order: { remindAt: 'ASC' },
    });
  }

  async create(
    createReminderDto: CreateReminderDto,
    user: User,
  ): Promise<Reminder> {
    const application = await this.applicationsRepository.findOne({
      where: { id: createReminderDto.applicationId, user: { id: user.id } },
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    const reminder = this.remindersRepository.create({
      title: createReminderDto.title,
      remindAt: new Date(createReminderDto.remindAt),
      notes: createReminderDto.notes || null,
      application,
      user,
    });

    return this.remindersRepository.save(reminder);
  }

  async update(
    id: string,
    updateReminderDto: UpdateReminderDto,
    user: User,
  ): Promise<Reminder> {
    const reminder = await this.findOneOwned(id, user);

    if (updateReminderDto.applicationId) {
      const application = await this.applicationsRepository.findOne({
        where: { id: updateReminderDto.applicationId, user: { id: user.id } },
      });
      if (!application) {
        throw new NotFoundException('Application not found');
      }
      reminder.application = application;
    }

    if (updateReminderDto.title !== undefined) {
      reminder.title = updateReminderDto.title;
    }
    if (updateReminderDto.remindAt !== undefined) {
      reminder.remindAt = new Date(updateReminderDto.remindAt);
    }
    if (updateReminderDto.notes !== undefined) {
      reminder.notes = updateReminderDto.notes || null;
    }

    return this.remindersRepository.save(reminder);
  }

  async remove(id: string, user: User): Promise<void> {
    const reminder = await this.findOneOwned(id, user);
    await this.remindersRepository.remove(reminder);
  }

  private async findOneOwned(id: string, user: User): Promise<Reminder> {
    const reminder = await this.remindersRepository.findOne({
      where: { id },
      relations: ['user', 'application'],
    });

    if (!reminder) {
      throw new NotFoundException('Reminder not found');
    }

    if (reminder.user.id !== user.id) {
      throw new ForbiddenException('You do not own this reminder');
    }

    return reminder;
  }
}
