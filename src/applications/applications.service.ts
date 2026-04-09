import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { Application } from './entities/application.entity';
import { StatusHistory } from './entities/status-history.entity';
import { CreateApplicationDto } from './dto/create-application.dto';
import { UpdateApplicationDto } from './dto/update-application.dto';
import { ChangeStatusDto } from './dto/change-status.dto';
import { ApplicationFiltersDto } from './dto/application-filters.dto';
import { User } from '../users/entities/user.entity';
import { Company } from '../companies/entities/company.entity';
import { Reminder } from '../reminders/entities/reminder.entity';
import { ApplicationStatus } from '../common/enums';

@Injectable()
export class ApplicationsService {
  constructor(
    @InjectRepository(Application)
    private readonly applicationsRepository: Repository<Application>,
    @InjectRepository(StatusHistory)
    private readonly statusHistoryRepository: Repository<StatusHistory>,
    @InjectRepository(Company)
    private readonly companiesRepository: Repository<Company>,
    @InjectRepository(Reminder)
    private readonly remindersRepository: Repository<Reminder>,
  ) {}

  async findAll(
    filters: ApplicationFiltersDto,
    user: User,
  ): Promise<{
    data: Application[];
    total: number;
    page: number;
    limit: number;
  }> {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;

    const qb: SelectQueryBuilder<Application> = this.applicationsRepository
      .createQueryBuilder('application')
      .leftJoinAndSelect('application.company', 'company')
      .where('application.userId = :userId', { userId: user.id });

    if (filters.status) {
      qb.andWhere('application.status = :status', { status: filters.status });
    }

    if (filters.workType) {
      qb.andWhere('application.workType = :workType', {
        workType: filters.workType,
      });
    }

    if (filters.companyId) {
      qb.andWhere('application.companyId = :companyId', {
        companyId: filters.companyId,
      });
    }

    if (filters.search) {
      qb.andWhere(
        '(application.jobTitle ILIKE :search OR company.name ILIKE :search OR application.tags ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    if (filters.salaryMin !== undefined) {
      qb.andWhere('application.salaryMin >= :salaryMin', {
        salaryMin: filters.salaryMin,
      });
    }

    if (filters.appliedAfter) {
      qb.andWhere('application.appliedDate >= :appliedAfter', {
        appliedAfter: filters.appliedAfter,
      });
    }

    if (filters.appliedBefore) {
      qb.andWhere('application.appliedDate <= :appliedBefore', {
        appliedBefore: filters.appliedBefore,
      });
    }

    if (filters.tag) {
      qb.andWhere('application.tags ILIKE :tag', {
        tag: `%${filters.tag}%`,
      });
    }

    qb.orderBy('application.createdAt', 'DESC');
    qb.skip(skip).take(limit);

    const [data, total] = await qb.getManyAndCount();

    return { data, total, page, limit };
  }

  async findOne(id: string, user: User): Promise<Application> {
    const application = await this.applicationsRepository.findOne({
      where: { id },
      relations: ['company', 'user', 'statusHistory', 'reminders'],
    });

    if (!application) {
      throw new NotFoundException('Application not found');
    }

    if (application.user.id !== user.id) {
      throw new ForbiddenException('You do not own this application');
    }

    return application;
  }

  async create(
    createApplicationDto: CreateApplicationDto,
    user: User,
  ): Promise<Application> {
    const company = await this.companiesRepository.findOne({
      where: { id: createApplicationDto.companyId, user: { id: user.id } },
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    const { companyId: _cid, ...rest } = createApplicationDto;
    void _cid;
    const application = this.applicationsRepository.create({
      ...rest,
      company,
      user,
    });

    return this.applicationsRepository.save(application);
  }

  async update(
    id: string,
    updateApplicationDto: UpdateApplicationDto,
    user: User,
  ): Promise<Application> {
    const application = await this.findOne(id, user);

    if (updateApplicationDto.companyId) {
      const company = await this.companiesRepository.findOne({
        where: { id: updateApplicationDto.companyId, user: { id: user.id } },
      });
      if (!company) {
        throw new NotFoundException('Company not found');
      }
      application.company = company;
    }

    const { companyId: _cid2, ...rest } = updateApplicationDto;
    void _cid2;
    Object.assign(application, rest);

    return this.applicationsRepository.save(application);
  }

  async remove(id: string, user: User): Promise<void> {
    const application = await this.findOne(id, user);
    await this.applicationsRepository.remove(application);
  }

  async changeStatus(
    id: string,
    changeStatusDto: ChangeStatusDto,
    user: User,
  ): Promise<Application> {
    const application = await this.findOne(id, user);

    // Save the status history record with explicit FK
    const statusHistory = this.statusHistoryRepository.create({
      fromStatus: application.status,
      toStatus: changeStatusDto.status,
      note: changeStatusDto.note || null,
      applicationId: application.id,
    });
    await this.statusHistoryRepository.save(statusHistory);

    await this.applicationsRepository.update(id, {
      status: changeStatusDto.status,
    });

    const result = await this.applicationsRepository
      .createQueryBuilder('app')
      .leftJoinAndSelect('app.company', 'company')
      .leftJoinAndSelect('app.statusHistory', 'sh')
      .leftJoinAndSelect('app.reminders', 'reminders')
      .where('app.id = :id', { id })
      .orderBy('sh.changedAt', 'ASC')
      .getOne();

    return result!;
  }

  async uploadResume(
    id: string,
    filePath: string,
    user: User,
  ): Promise<{ message: string; filePath: string }> {
    const application = await this.findOne(id, user);
    application.resumeFilePath = filePath;
    await this.applicationsRepository.save(application);

    return { message: 'Resume uploaded', filePath };
  }

  async getStats(user: User) {
    const total = await this.applicationsRepository.count({
      where: { user: { id: user.id } },
    });

    const statusCounts = await this.applicationsRepository
      .createQueryBuilder('app')
      .select('app.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .where('app.userId = :userId', { userId: user.id })
      .groupBy('app.status')
      .getRawMany<{ status: string; count: string }>();

    const byStatus: Record<string, number> = {};
    for (const row of statusCounts) {
      byStatus[row.status] = parseInt(row.count, 10);
    }

    const totalApplied = total - (byStatus[ApplicationStatus.WISHLIST] || 0);

    const beyondApplied =
      totalApplied - (byStatus[ApplicationStatus.APPLIED] || 0);
    const responseRate =
      totalApplied > 0
        ? Math.round((beyondApplied / totalApplied) * 1000) / 10
        : 0;

    const offerCount = byStatus[ApplicationStatus.OFFER] || 0;
    const offerRate =
      totalApplied > 0
        ? Math.round((offerCount / totalApplied) * 1000) / 10
        : 0;

    const upcomingReminders = await this.remindersRepository.count({
      where: { user: { id: user.id }, sent: false },
    });

    const recentActivity = await this.statusHistoryRepository
      .createQueryBuilder('sh')
      .leftJoinAndSelect('sh.application', 'app')
      .leftJoinAndSelect('app.company', 'company')
      .where('app.userId = :userId', { userId: user.id })
      .orderBy('sh.changedAt', 'DESC')
      .take(5)
      .getMany();

    const recentActivityFormatted = recentActivity.map((sh) => ({
      applicationId: sh.application.id,
      jobTitle: sh.application.jobTitle,
      company: sh.application.company?.name || null,
      changedAt: sh.changedAt,
      toStatus: sh.toStatus,
    }));

    return {
      total,
      byStatus,
      responseRate,
      offerRate,
      upcomingReminders,
      recentActivity: recentActivityFormatted,
    };
  }
}
