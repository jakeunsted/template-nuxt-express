# Security

Please do not open a public issue for a security problem. Use **Report a vulnerability** on this repository's Security tab, which only the maintainer can see. Include the steps to reproduce it if you can.

Only the latest version on `main` gets fixes. Projects made from this template are separate copies, so they need to apply fixes themselves.

## Before you go live

- Add email verification and password reset. Neither is included.
- Use a new `JWT_SECRET` for each environment.
- Set `TRUST_PROXY` to match your hosting. Too low and everyone shares one rate limit. Too high and the limits can be dodged.
- Rate limits are held in memory. Move them to Redis before running several copies.
- Turn on Dependabot alerts and secret scanning in your new repository. GitHub does not copy those settings from a template.
