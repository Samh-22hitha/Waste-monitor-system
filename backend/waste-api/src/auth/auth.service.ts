import {
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PasswordHasher, TokenService } from '@nestjs/authentication';
import { UsersService } from '../users/users.service';
import { SignInDto, SignUpDto } from './auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenService: TokenService,
  ) {}

  async signUp(dto: SignUpDto) {
    const passwordHash = await this.passwordHasher.hash(dto.password);
    const user = await this.usersService.createWithPassword(
      dto.email,
      passwordHash,
    );
    const tokens = await this.tokenService.issue(user.id, {
      method: 'password',
    });

    return { user, ...tokens };
  }

  async signIn(dto: SignInDto) {
    const found = await this.usersService.findCredentials(dto.email);
    if (!found) {
      throw new NotFoundException(
        'User not found. Please create a new account.',
      );
    }

    const passwordIsValid = await this.passwordHasher.verify(
      dto.password,
      found.passwordHash,
    );

    if (!passwordIsValid) {
      throw new UnauthorizedException('Invalid password');
    }

    const tokens = await this.tokenService.issue(found.user.id, {
      method: 'password',
    });

    return { user: found.user, ...tokens };
  }
}
