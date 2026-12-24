import { BadRequestException, Body, Controller, HttpCode, Post } from '@nestjs/common';
import { z } from 'zod';
import { CurrentUser } from '../../common/auth/decorators';
import { AuthUser } from '../../common/auth/roles';
import { Zod } from '../../common/validation/zod.pipe';
import { deleteDto } from '../businesses/businesses.dto';
import { BusinessesService } from '../businesses/businesses.service';
import { AuthService } from './auth.service';

/** Permanent deletion needs the password again. */
@Controller('business')
export class AccountController {
  constructor(private readonly auth: AuthService, private readonly businesses: BusinessesService) {}

  @Post('delete') @HttpCode(204)
  async delete(@CurrentUser() user: AuthUser, @Body(new Zod(deleteDto)) body: z.infer<typeof deleteDto>) {
    if (!(await this.auth.passwordMatches(user, body.password))) throw new BadRequestException('The password is wrong');
    await this.businesses.deleteEverything();
  }
}
