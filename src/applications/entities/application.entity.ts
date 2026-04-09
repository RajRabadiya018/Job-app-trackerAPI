import {
  Column,
  CreateDateColumn,
  Entity,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApplicationStatus, WorkType } from '../../common/enums';
import { Company } from '../../companies/entities/company.entity';
import { Reminder } from '../../reminders/entities/reminder.entity';
import { User } from '../../users/entities/user.entity';
import { StatusHistory } from './status-history.entity';

@Entity('applications')
export class Application {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column()
  jobTitle: string;

  @Column({
    type: 'enum',
    enum: ApplicationStatus,
    default: ApplicationStatus.WISHLIST,
  })
  status: ApplicationStatus;

  @Column({ type: 'enum', enum: WorkType, default: WorkType.ONSITE })
  workType: WorkType;

  @Column({ type: 'int', nullable: true })
  salaryMin: number | null; // cents

  @Column({ type: 'int', nullable: true })
  salaryMax: number | null; // cents

  @Column({ type: 'date', nullable: true })
  appliedDate: string | null;

  @Column({ type: 'varchar', nullable: true })
  jobUrl: string | null;

  @Column({ type: 'varchar', nullable: true })
  resumeFilePath: string | null; // file upload

  @Column({ type: 'text', nullable: true })
  coverLetter: string | null;

  @Column({ type: 'text', nullable: true })
  notes: string | null;

  @Column('simple-array', { default: '' })
  tags: string[];

  @ManyToOne(() => Company, (c) => c.applications, { onDelete: 'CASCADE' })
  company: Company;

  @ManyToOne(() => User, (u) => u.applications, { onDelete: 'CASCADE' })
  user: User;

  @OneToMany(() => StatusHistory, (sh) => sh.application)
  statusHistory: StatusHistory[];

  @OneToMany(() => Reminder, (r) => r.application)
  reminders: Reminder[];

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
