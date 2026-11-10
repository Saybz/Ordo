import {
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';
import type { RegisterRequest } from '@ordo/shared-types';

export class RegisterDto implements RegisterRequest {
  @IsEmail()
  email!: string;

  @IsString()
  @MinLength(8)
  @MaxLength(200)
  password!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(100)
  displayName!: string;

  /** Requis en prod (AUTH_REGISTER_INVITE) ; ignoré si AUTH_OPEN_REGISTER=true. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  invite?: string;
}
