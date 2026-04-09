import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { RemindersService } from './reminders.service';
import { CreateReminderDto } from './dto/create-reminder.dto';
import { UpdateReminderDto } from './dto/update-reminder.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { User } from '../users/entities/user.entity';

@ApiTags('reminders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reminders')
export class RemindersController {
  constructor(private readonly remindersService: RemindersService) {}

  @Get()
  @ApiOperation({ summary: 'List upcoming reminders (not yet sent)' })
  findUpcoming(@CurrentUser() user: User) {
    return this.remindersService.findUpcoming(user);
  }

  @Post()
  @ApiOperation({ summary: 'Create a reminder for an application' })
  create(
    @Body() createReminderDto: CreateReminderDto,
    @CurrentUser() user: User,
  ) {
    return this.remindersService.create(createReminderDto, user);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update reminder' })
  update(
    @Param('id') id: string,
    @Body() updateReminderDto: UpdateReminderDto,
    @CurrentUser() user: User,
  ) {
    return this.remindersService.update(id, updateReminderDto, user);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete reminder' })
  remove(@Param('id') id: string, @CurrentUser() user: User) {
    return this.remindersService.remove(id, user);
  }
}
