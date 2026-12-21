import { Body, Controller, Post, Get, Req, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

@ApiTags('Authentication')
@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto, @Res({ passthrough: true }) res: Response) {
    const session = await this.auth.register(dto);
    this.setRefreshCookie(res, session.refreshToken);
    return {
      success: true,
      message: 'Organization registered successfully',
      data: { accessToken: session.accessToken, user: session.user, organizationId: session.organizationId },
    };
  }

  @Post('login')
  async login(@Body() dto: LoginDto, @Res({ passthrough: true }) res: Response) {
    const session = await this.auth.login(dto);
    this.setRefreshCookie(res, session.refreshToken);
    return {
      success: true,
      message: 'Login successful',
      data: { accessToken: session.accessToken, user: session.user, organizationId: session.organizationId },
    };
  }

  @Post('refresh')
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const session = await this.auth.refresh(req.cookies?.refreshToken);
    this.setRefreshCookie(res, session.refreshToken);
    return {
      success: true,
      data: { accessToken: session.accessToken, user: session.user, organizationId: session.organizationId },
    };
  }

  @Post('logout')
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.refreshToken);
    res.clearCookie('refreshToken', { path: '/api/v1/auth' });
    return { success: true, message: 'Logout successful', data: null };
  }

  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @Get('me')
  async me(@CurrentUser() user: { id: string }) {
    return { success: true, data: await this.auth.me(user.id) };
  }

  private setRefreshCookie(res: Response, token: string) {
    res.cookie('refreshToken', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/api/v1/auth',
      maxAge: 30 * 24 * 60 * 60 * 1000,
    });
  }
}
