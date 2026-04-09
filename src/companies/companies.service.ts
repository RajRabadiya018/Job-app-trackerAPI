import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Company } from './entities/company.entity';
import { CreateCompanyDto } from './dto/create-company.dto';
import { UpdateCompanyDto } from './dto/update-company.dto';
import { User } from '../users/entities/user.entity';

@Injectable()
export class CompaniesService {
  constructor(
    @InjectRepository(Company)
    private readonly companiesRepository: Repository<Company>,
  ) {}

  async findAll(user: User): Promise<Company[]> {
    return this.companiesRepository.find({
      where: { user: { id: user.id } },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string, user: User): Promise<Company> {
    const company = await this.companiesRepository.findOne({
      where: { id },
      relations: ['applications', 'user'],
    });

    if (!company) {
      throw new NotFoundException('Company not found');
    }

    if (company.user.id !== user.id) {
      throw new ForbiddenException('You do not own this company');
    }

    return company;
  }

  async create(
    createCompanyDto: CreateCompanyDto,
    user: User,
  ): Promise<Company> {
    const company = this.companiesRepository.create({
      ...createCompanyDto,
      user,
    });
    return this.companiesRepository.save(company);
  }

  async update(
    id: string,
    updateCompanyDto: UpdateCompanyDto,
    user: User,
  ): Promise<Company> {
    const company = await this.findOne(id, user);
    Object.assign(company, updateCompanyDto);
    return this.companiesRepository.save(company);
  }

  async remove(id: string, user: User): Promise<void> {
    const company = await this.findOne(id, user);
    await this.companiesRepository.remove(company);
  }
}
