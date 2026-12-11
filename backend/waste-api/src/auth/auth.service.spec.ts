import { jest } from '@jest/globals';
import { NotFoundException, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  const usersService = {
    createWithPassword: jest.fn(),
    findCredentials: jest.fn(),
  };

  const passwordHasher = {
    hash: jest.fn(),
    verify: jest.fn(),
  };

  const tokenService = {
    issue: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: PasswordHasher, useValue: passwordHasher },
        { provide: TokenService, useValue: tokenService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('throws NotFoundException prompting account creation when user does not exist', async () => {
    usersService.findCredentials.mockResolvedValue(null);

    await expect(
      service.signIn({ email: 'missing@example.com', password: 'Password1!' }),
    ).rejects.toThrow(
      new NotFoundException('User not found. Please create a new account.'),
    );
  });

  it('throws UnauthorizedException when password is wrong for an existing user', async () => {
    usersService.findCredentials.mockResolvedValue({
      user: { id: '1', email: 'user@example.com', roles: ['resident'] },
      passwordHash: 'hashed',
    });
    passwordHasher.verify.mockResolvedValue(false);

    await expect(
      service.signIn({ email: 'user@example.com', password: 'WrongPass1!' }),
    ).rejects.toThrow(UnauthorizedException);
  });
});
