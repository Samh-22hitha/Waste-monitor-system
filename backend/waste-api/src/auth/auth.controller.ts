import {
  Body,
  Controller,
  HttpCode,
  Post,
} from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import { AuthService } from './auth.service';
import { SignInDto, SignUpDto } from './auth.dto';
import { Throttle } from '@nestjs/throttler';

@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('sign-up')
  signUp(@Body() dto: SignUpDto) {
    return this.authService.signUp(dto);
  }

  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @Post('sign-in')
  @HttpCode(200)
  signIn(@Body() dto: SignInDto) {
    return this.authService.signIn(dto);
  }
}