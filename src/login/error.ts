import { OAuth2Error } from '../oauth2/errors.ts';
import { LoginSession } from './types.ts';

type ChallengeErrorCode =
  // Account is not activated
  | 'account_not_active'
  // The principal associated with the credentials is not a user.
  | 'not_a_user'
  // The user doesn't have any credentials set up.
  | 'no_credentials'
  // Username or password was wrong.
  | 'username_or_password_invalid'
  // Username must be provided.
  | 'username_required'
  // Password must be provided.
  | 'password_required'
  // User must enter a TOTP code to continue.
  | 'totp_required'
  // The TOTP code that was provided is invalid.
  | 'totp_invalid'
  // The user must enter the code sent to them by email.
  | 'email_otp_required'
  // The OTP code the user entered was invalid or expired.
  | 'email_otp_invalid'
  // The email address used to log in was not verified.
  | 'email_not_verified'
  // Email verification expired and the user must enter a OTP to continue
  | 'email_verification_code_invalid'
  // User tried to log in with an incorrect password one too many times.
  | 'too_many_failed_login_attempts'
  // Credentials were provided for an auth factor the user doesn't have set up.
  | 'unexpected_credentials';

type ExtraParams = {
  censored_email?: string;
};

export class A12nLoginChallengeError extends OAuth2Error {

  httpStatus = 400;
  errorCode: ChallengeErrorCode;
  session: LoginSession | null;
  extraParams: ExtraParams;

  constructor(message: string, errorCode: ChallengeErrorCode, extraParams: ExtraParams = {}, session?: LoginSession) {

    super(message);
    this.errorCode = errorCode;
    this.session = session ?? null;
    this.extraParams = extraParams;

  }

  serializeErrorBody() {

    if (this.session) {
      return {
        error: this.errorCode,
        error_description: this.message,
        auth_session: this.session.authSession,
        expires_at: this.session.expiresAt,
        ...this.extraParams,
      };
    } else {
      return {
        error: this.errorCode,
        error_description: this.message,
        ...this.extraParams,
      };
    }

  }

}

/**
 * Errors thrown from validateUserCredentials.
 */
export class TooManyLoginAttemptsError extends Error {}
export class IncorrectPassword extends Error {}

