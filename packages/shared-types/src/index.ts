export const healthPath = 'health';

export type HealthResponse = {
  status: 'ok';
};

export function buildHealthResponse(): HealthResponse {
  return { status: 'ok' };
}
