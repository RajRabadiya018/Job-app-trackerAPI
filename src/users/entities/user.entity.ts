import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { Company } from '../../companies/entities/company.entity';
import { Application } from '../../applications/entities/application.entity';
import { Reminder } from '../../reminders/entities/reminder.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  email: string;

  @Column()
  password: string;

  @Column()
  name: string;

  @OneToMany(() => Company, (c) => c.user)
  companies: Company[];

  @OneToMany(() => Application, (a) => a.user)
  applications: Application[];

  @OneToMany(() => Reminder, (r) => r.user)
  reminders: Reminder[];

  @CreateDateColumn()
  createdAt: Date;
}
