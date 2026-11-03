import { primaryWebOrigin } from '../web-origins';

export type BoiteConfig = {
  key: Buffer;
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  webOrigin: string;
};

/** `null` tant qu'il manque la clé ou le client Google : la connexion reste indisponible. */
export function loadBoiteConfig(
  env: NodeJS.ProcessEnv = process.env,
): BoiteConfig | null {
  const keyRaw = env.ORDO_BOITE_KEY?.trim();
  const clientId = env.ORDO_GMAIL_CLIENT_ID?.trim();
  const clientSecret = env.ORDO_GMAIL_CLIENT_SECRET?.trim();
  const redirectUri = env.ORDO_GMAIL_REDIRECT_URI?.trim();
  const webOriginRaw = env.WEB_ORIGIN?.trim();
  if (!keyRaw || !clientId || !clientSecret || !redirectUri || !webOriginRaw) {
    return null;
  }
  const key = Buffer.from(keyRaw, 'base64');
  if (key.length !== 32) {
    throw new Error('ORDO_BOITE_KEY must be 32 bytes in base64');
  }
  return {
    key,
    clientId,
    clientSecret,
    redirectUri,
    webOrigin: primaryWebOrigin(webOriginRaw),
  };
}
