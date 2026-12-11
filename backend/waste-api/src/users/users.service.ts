import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QueryUsersDto } from './dto/query-users.dto';
import { User } from './entities/user.entity';

export type AuthUser = {
  id: string;
  email: string;
  roles: string[];
};

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepository: Repository<User>,
  ) {}

  async createWithPassword(email: string, passwordHash: string): Promise<AuthUser> {
    const user = this.usersRepository.create({
      email: this.normalizeEmail(email),
      passwordHash,
      role: 'resident',
    });

    try {
      return this.toAuthUser(await this.usersRepository.save(user));
    } catch (error) {
      if ((error as { code?: string }).code === '23505') {
        throw new ConflictException('That email is already registered');
      }
      throw error;
    }
  }

  async findCredentials(email: string) {
    const user = await this.usersRepository.findOneBy({
      email: this.normalizeEmail(email),
    });

    return user
      ? { user: this.toAuthUser(user), passwordHash: user.passwordHash }
      : null;
  }

  async findById(id: string): Promise<AuthUser | null> {
    const numericId = Number(id);
    if (!Number.isInteger(numericId) || numericId < 1) return null;

    const user = await this.usersRepository.findOneBy({ id: numericId });
    return user ? this.toAuthUser(user) : null;
  }

  async findAll(query: QueryUsersDto = {}) {
    const users = await this.usersRepository.find({
      where: query.role ? { role: query.role } : {},
      order: { id: 'ASC' },
    });

    return {
      data: users.map((user) => ({
        id: user.id,
        email: user.email,
        role: user.role,
        createdAt: user.createdAt,
      })),
    };
  }

  async updateRole(id: number, role: 'resident' | 'collector' | 'admin') {
    const result = await this.usersRepository.update(id, { role });
    if (!result.affected) {
      throw new NotFoundException(`User ${id} was not found`);
    }
    const user = await this.usersRepository.findOneBy({ id });
    if (!user) {
      throw new NotFoundException(`User ${id} was not found`);
    }
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  private normalizeEmail(email: string) {
    return email.trim().normalize('NFC').toLowerCase();
  }

  private toAuthUser(user: User): AuthUser {
    return {
      id: String(user.id),
      email: user.email,
      roles: [user.role],
    };
  }
}
