import { Injectable } from '@nestjs/common';
import type { BoiteConfig } from './boite-config';
import {
  collectAttachments,
  type GmailAttachmentRef,
  type GmailPart,
} from './gmail-parts';

const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GMAIL_BASE = 'https://gmail.googleapis.com/gmail/v1/users/me';
const PROFILE_URL = `${GMAIL_BASE}/profile`;
/** Relevé + création de brouillons (pas d’envoi). */
const SCOPE = [
  'https://www.googleapis.com/auth/gmail.readonly',
  'https://www.googleapis.com/auth/gmail.compose',
].join(' ');

export class GmailOAuthError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
  }
}

type TokenResponse = {
  access_token?: string;
  refresh_token?: string;
};

type ProfileResponse = {
  emailAddress?: string;
};

type ListResponse = {
  messages?: { id: string }[];
};

type MessageResponse = {
  id?: string;
  payload?: GmailPart;
};

type AttachmentResponse = {
  data?: string;
};

/** OAuth Gmail : lecture + brouillons (`drafts.create`), pas `messages.send`. */
@Injectable()
export class GmailOAuth {
  private readonly fetchImpl: typeof fetch = fetch;

  authorizeUrl(config: BoiteConfig, state: string): string {
    const url = new URL(AUTH_URL);
    url.searchParams.set('client_id', config.clientId);
    url.searchParams.set('redirect_uri', config.redirectUri);
    url.searchParams.set('response_type', 'code');
    url.searchParams.set('scope', SCOPE);
    url.searchParams.set('access_type', 'offline');
    url.searchParams.set('prompt', 'consent');
    url.searchParams.set('state', state);
    return url.toString();
  }

  async exchange(
    config: BoiteConfig,
    code: string,
  ): Promise<{ refreshToken: string; accessToken: string }> {
    const body = new URLSearchParams({
      code,
      client_id: config.clientId,
      client_secret: config.clientSecret,
      redirect_uri: config.redirectUri,
      grant_type: 'authorization_code',
    });
    const response = await this.fetchImpl(TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!response.ok) throw new GmailOAuthError('token');
    const json = (await response.json()) as TokenResponse;
    if (!json.refresh_token || !json.access_token) {
      throw new GmailOAuthError('token');
    }
    return { refreshToken: json.refresh_token, accessToken: json.access_token };
  }

  async refreshAccessToken(
    config: BoiteConfig,
    refreshToken: string,
  ): Promise<string> {
    const body = new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    });
    const response = await this.fetchImpl(TOKEN_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!response.ok) throw new GmailOAuthError('refresh');
    const json = (await response.json()) as TokenResponse;
    if (!json.access_token) throw new GmailOAuthError('refresh');
    return json.access_token;
  }

  async profileEmail(accessToken: string): Promise<string> {
    const response = await this.fetchImpl(PROFILE_URL, {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) throw new GmailOAuthError('profile');
    const json = (await response.json()) as ProfileResponse;
    const email = json.emailAddress?.trim();
    if (!email) throw new GmailOAuthError('profile');
    return email;
  }

  async listMessageIds(
    accessToken: string,
    maxResults: number,
  ): Promise<string[]> {
    const url = new URL(`${GMAIL_BASE}/messages`);
    url.searchParams.set('q', 'has:attachment');
    url.searchParams.set('maxResults', String(maxResults));
    const response = await this.fetchImpl(url, {
      headers: { authorization: `Bearer ${accessToken}` },
    });
    if (!response.ok) throw new GmailOAuthError('list');
    const json = (await response.json()) as ListResponse;
    return (json.messages ?? []).map((m) => m.id).filter(Boolean);
  }

  async messageAttachments(
    accessToken: string,
    messageId: string,
  ): Promise<GmailAttachmentRef[]> {
    const response = await this.fetchImpl(
      `${GMAIL_BASE}/messages/${encodeURIComponent(messageId)}?format=full`,
      { headers: { authorization: `Bearer ${accessToken}` } },
    );
    if (!response.ok) throw new GmailOAuthError('message');
    const json = (await response.json()) as MessageResponse;
    return collectAttachments(json.payload);
  }

  async downloadAttachment(
    accessToken: string,
    messageId: string,
    attachmentId: string,
  ): Promise<Buffer> {
    const response = await this.fetchImpl(
      `${GMAIL_BASE}/messages/${encodeURIComponent(messageId)}/attachments/${encodeURIComponent(attachmentId)}`,
      { headers: { authorization: `Bearer ${accessToken}` } },
    );
    if (!response.ok) throw new GmailOAuthError('attachment');
    const json = (await response.json()) as AttachmentResponse;
    if (!json.data) throw new GmailOAuthError('attachment');
    return Buffer.from(json.data, 'base64url');
  }

  /**
   * Crée un brouillon. `raw` = RFC 2822 en base64url.
   * Échec 403 → souvent portée insuffisante (reconnecter).
   */
  async createDraft(
    accessToken: string,
    raw: string,
  ): Promise<{ draftId: string; messageId: string | null }> {
    const response = await this.fetchImpl(`${GMAIL_BASE}/drafts`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${accessToken}`,
        'content-type': 'application/json',
      },
      body: JSON.stringify({ message: { raw } }),
    });
    if (!response.ok) {
      throw new GmailOAuthError('draft', response.status);
    }
    const json = (await response.json()) as {
      id?: string;
      message?: { id?: string };
    };
    if (!json.id) throw new GmailOAuthError('draft');
    return { draftId: json.id, messageId: json.message?.id ?? null };
  }
}
