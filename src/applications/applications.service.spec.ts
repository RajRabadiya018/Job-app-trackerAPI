import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ApplicationStatus, WorkType } from '../common/enums';
import { Company } from '../companies/entities/company.entity';
import { Reminder } from '../reminders/entities/reminder.entity';
import { User } from '../users/entities/user.entity';
import { ApplicationsService } from './applications.service';
import { Application } from './entities/application.entity';
import { StatusHistory } from './entities/status-history.entity';

const mockUser: User = {
  id: 'user-uuid-1',
  email: 'test@example.com',
  password: 'hashed',
  name: 'Test User',
  companies: [],
  applications: [],
  reminders: [],
  createdAt: new Date(),
};

const mockCompany: Company = {
  id: 'company-uuid-1',
  name: 'Test Company',
  website: null,
  industry: null,
  location: null,
  notes: null,
  user: mockUser,
  applications: [],
  createdAt: new Date(),
};

const mockApplication: Application = {
  id: 'app-uuid-1',
  jobTitle: 'Software Engineer',
  status: ApplicationStatus.APPLIED,
  workType: WorkType.REMOTE,
  salaryMin: 50000,
  salaryMax: 80000,
  appliedDate: '2024-01-15',
  jobUrl: null,
  resumeFilePath: null,
  coverLetter: null,
  notes: null,
  tags: [],
  company: mockCompany,
  user: mockUser,
  statusHistory: [],
  reminders: [],
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('ApplicationsService', () => {
  let service: ApplicationsService;

  const mockApplicationsRepository = {
    findOne: jest.fn(),
    find: jest.fn(),
    create: jest.fn(),
    save: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    count: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockStatusHistoryRepository = {
    create: jest.fn(),
    save: jest.fn(),
    createQueryBuilder: jest.fn(),
  };

  const mockCompaniesRepository = {
    findOne: jest.fn(),
  };

  const mockRemindersRepository = {
    count: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ApplicationsService,
        {
          provide: getRepositoryToken(Application),
          useValue: mockApplicationsRepository,
        },
        {
          provide: getRepositoryToken(StatusHistory),
          useValue: mockStatusHistoryRepository,
        },
        {
          provide: getRepositoryToken(Company),
          useValue: mockCompaniesRepository,
        },
        {
          provide: getRepositoryToken(Reminder),
          useValue: mockRemindersRepository,
        },
      ],
    }).compile();

    service = module.get<ApplicationsService>(ApplicationsService);

    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('changeStatus', () => {
    it('should create a StatusHistory record and update application status', async () => {
      const changeStatusDto = {
        status: ApplicationStatus.INTERVIEW,
        note: 'Scheduled for interview',
      };

      const statusHistoryEntry: StatusHistory = {
        id: 'sh-uuid-1',
        fromStatus: ApplicationStatus.APPLIED,
        toStatus: ApplicationStatus.INTERVIEW,
        note: 'Scheduled for interview',
        applicationId: 'app-uuid-1',
        application: mockApplication,
        changedAt: new Date(),
      };

      const updatedApplication = {
        ...mockApplication,
        status: ApplicationStatus.INTERVIEW,
        statusHistory: [statusHistoryEntry],
      };

      mockApplicationsRepository.findOne.mockResolvedValueOnce({
        ...mockApplication,
      });

      mockStatusHistoryRepository.create.mockReturnValue(statusHistoryEntry);
      mockStatusHistoryRepository.save.mockResolvedValue(statusHistoryEntry);
      mockApplicationsRepository.update.mockResolvedValue({ affected: 1 });

      const mockQb = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(updatedApplication),
      };
      mockApplicationsRepository.createQueryBuilder.mockReturnValue(mockQb);

      const result = await service.changeStatus(
        'app-uuid-1',
        changeStatusDto,
        mockUser,
      );

      expect(mockStatusHistoryRepository.create).toHaveBeenCalledWith({
        fromStatus: ApplicationStatus.APPLIED,
        toStatus: ApplicationStatus.INTERVIEW,
        note: 'Scheduled for interview',
        applicationId: 'app-uuid-1',
      });
      expect(mockStatusHistoryRepository.save).toHaveBeenCalledWith(
        statusHistoryEntry,
      );

      // Verify application status was updated via update()
      expect(mockApplicationsRepository.update).toHaveBeenCalledWith(
        'app-uuid-1',
        { status: ApplicationStatus.INTERVIEW },
      );

      // Verify result contains statusHistory
      expect(result).toBeDefined();
      expect(result.statusHistory).toHaveLength(1);
      expect(result.statusHistory[0].fromStatus).toBe(
        ApplicationStatus.APPLIED,
      );
      expect(result.statusHistory[0].toStatus).toBe(
        ApplicationStatus.INTERVIEW,
      );
    });

    it('should throw NotFoundException if application not found', async () => {
      mockApplicationsRepository.findOne.mockResolvedValue(null);

      await expect(
        service.changeStatus(
          'non-existent',
          { status: ApplicationStatus.INTERVIEW },
          mockUser,
        ),
      ).rejects.toThrow('Application not found');
    });
  });

  describe('getStats', () => {
    it('should return correct rate calculations', async () => {
      // Total: 42 apps
      mockApplicationsRepository.count.mockResolvedValue(42);

      // Status breakdown
      const statusCounts = [
        { status: ApplicationStatus.WISHLIST, count: '5' },
        { status: ApplicationStatus.APPLIED, count: '20' },
        { status: ApplicationStatus.INTERVIEW, count: '8' },
        { status: ApplicationStatus.OFFER, count: '2' },
        { status: ApplicationStatus.REJECTED, count: '7' },
      ];

      const mockQb = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(statusCounts),
      };
      mockApplicationsRepository.createQueryBuilder.mockReturnValue(mockQb);

      mockRemindersRepository.count.mockResolvedValue(3);

      const mockShQb = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      mockStatusHistoryRepository.createQueryBuilder.mockReturnValue(mockShQb);

      const result = await service.getStats(mockUser);

      expect(result.total).toBe(42);
      expect(result.byStatus).toEqual({
        [ApplicationStatus.WISHLIST]: 5,
        [ApplicationStatus.APPLIED]: 20,
        [ApplicationStatus.INTERVIEW]: 8,
        [ApplicationStatus.OFFER]: 2,
        [ApplicationStatus.REJECTED]: 7,
      });

      expect(result.responseRate).toBe(45.9);

      expect(result.offerRate).toBe(5.4);

      expect(result.upcomingReminders).toBe(3);
      expect(result.recentActivity).toEqual([]);
    });

    it('should return 0 rates when no applications applied', async () => {
      mockApplicationsRepository.count.mockResolvedValue(5);

      const statusCounts = [{ status: ApplicationStatus.WISHLIST, count: '5' }];

      const mockQb = {
        select: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        groupBy: jest.fn().mockReturnThis(),
        getRawMany: jest.fn().mockResolvedValue(statusCounts),
      };
      mockApplicationsRepository.createQueryBuilder.mockReturnValue(mockQb);
      mockRemindersRepository.count.mockResolvedValue(0);

      const mockShQb = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      mockStatusHistoryRepository.createQueryBuilder.mockReturnValue(mockShQb);

      const result = await service.getStats(mockUser);

      expect(result.responseRate).toBe(0);
      expect(result.offerRate).toBe(0);
    });
  });
});
