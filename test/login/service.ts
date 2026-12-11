import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';

import { assertNoUnexpectedCredentials } from '../../src/login/service.ts';
import { A12nLoginChallengeError } from '../../src/login/error.ts';
import { LoginChallengePassword } from '../../src/login/challenge/password.ts';
import { LoginChallengeEmailVerification } from '../../src/login/challenge/email-verification.ts';
import { LoginChallengeTotp } from '../../src/login/challenge/totp.ts';
import { LoginChallengeEmailOtp } from '../../src/login/challenge/email-otp.ts';
import { LoginSession } from '../../src/login/types.ts';
import { PrincipalIdentity, User } from '../../src/types.ts';

describe('assertNoUnexpectedCredentials', () => {

  const placeholder = {};
  const user = placeholder as User;
  const identity = placeholder as PrincipalIdentity;
  const log = async () => {};

  const password = new LoginChallengePassword(user, identity, log, '127.0.0.1');
  const emailVerification = new LoginChallengeEmailVerification(user, identity, log, '127.0.0.1');
  const totp = new LoginChallengeTotp(user, identity, log, '127.0.0.1');
  const emailOtp = new LoginChallengeEmailOtp(user, identity, log, '127.0.0.1');
  const allChallenges = [password, emailVerification, totp, emailOtp];

  function session(challengesCompleted: LoginSession['challengesCompleted'] = []): LoginSession {
    return {
      authSession: 'test',
      appClientId: 1,
      expiresAt: Math.floor(Date.now() / 1000) + 60,
      principalId: 1,
      principalIdentityId: 1,
      challengesCompleted,
    };
  }

  function isUnexpectedCredentials(err: unknown) {
    return err instanceof A12nLoginChallengeError && err.errorCode === 'unexpected_credentials';
  }

  it('should allow credentials for factors the user has set up', () => {

    assertNoUnexpectedCredentials(allChallenges, [password, totp], session(), {
      username: 'user@example.org',
      password: 'password',
      totp_code: '123456',
    });

  });

  it('should reject a totp_code if the user has no TOTP device', () => {

    assert.throws(
      () => assertNoUnexpectedCredentials(allChallenges, [password], session(), {
        username: 'user@example.org',
        password: 'password',
        totp_code: '123456',
      }),
      isUnexpectedCredentials,
    );

  });

  it('should reject an email_otp_code if the user has no MFA email', () => {

    assert.throws(
      () => assertNoUnexpectedCredentials(allChallenges, [password], session(), {
        username: 'user@example.org',
        password: 'password',
        email_otp_code: '123456',
      }),
      isUnexpectedCredentials,
    );

  });

  it('should reject a password if the user has no password', () => {

    assert.throws(
      () => assertNoUnexpectedCredentials(allChallenges, [emailOtp], session(), {
        username: 'user@example.org',
        password: 'password',
      }),
      isUnexpectedCredentials,
    );

  });

  it('should allow re-submitting a factor that was completed earlier in the session', () => {

    // After an email address is verified, the user no longer has the
    // email-verification challenge.
    assertNoUnexpectedCredentials(allChallenges, [password], session(['email-verification']), {
      password: 'password',
      email_verification_code: '123456',
    });

  });

});
