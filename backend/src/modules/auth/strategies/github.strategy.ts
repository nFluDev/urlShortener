import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-github2';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(config: ConfigService) {
    super({
      clientID: config.get<string>('oauth.github.clientId'),
      clientSecret: config.get<string>('oauth.github.clientSecret'),
      callbackURL: config.get<string>('oauth.github.callbackUrl'),
      scope: ['user:email'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: any,
    done: Function,
  ) {
    const { id, emails, displayName, username, photos } = profile;
    const user = {
      githubId: String(id),
      email: emails?.[0]?.value,
      displayName: displayName || username,
      username,
      avatar: photos?.[0]?.value,
    };
    done(null, user);
  }
}
