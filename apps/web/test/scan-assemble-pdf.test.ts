import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { assembleScanPdf } from '../lib/scan/assemble-pdf.ts';

/** JPEG 2×2 généré localement, valide pour pdf-lib. */
const TINY_JPEG = Buffer.from(
  '/9j/4AAQSkZJRgABAQAASABIAAD/4QBMRXhpZgAATU0AKgAAAAgAAYdpAAQAAAABAAAAGgAAAAAAA6ABAAMAAAABAAEAAKACAAQAAAABAAAAAqADAAQAAAABAAAAAgAAAAD/7QA4UGhvdG9zaG9wIDMuMAA4QklNBAQAAAAAAAA4QklNBCUAAAAAABDUHYzZjwCyBOmACZjs+EJ+/8AAEQgAAgACAwEiAAIRAQMRAf/EAB8AAAEFAQEBAQEBAAAAAAAAAAABAgMEBQYHCAkKC//EALUQAAIBAwMCBAMFBQQEAAABfQECAwAEEQUSITFBBhNRYQcicRQygZGhCCNCscEVUtHwJDNicoIJChYXGBkaJSYnKCkqNDU2Nzg5OkNERUZHSElKU1RVVldYWVpjZGVmZ2hpanN0dXZ3eHl6g4SFhoeIiYqSk5SVlpeYmZqio6Slpqeoqaqys7S1tre4ubrCw8TFxsfIycrS09TV1tfY2drh4uPk5ebn6Onq8fLz9PX29/j5+v/EAB8BAAMBAQEBAQEBAQEAAAAAAAABAgMEBQYHCAkKC//EALURAAIBAgQEAwQHBQQEAAECdwABAgMRBAUhMQYSQVEHYXETIjKBCBRCkaGxwQkjM1LwFWJy0QoWJDThJfEXGBkaJicoKSo1Njc4OTpDREVGR0hJSlNUVVZXWFlaY2RlZmdoaWpzdHV2d3h5eoKDhIWGh4iJipKTlJWWl5iZmqKjpKWmp6ipqrKztLW2t7i5usLDxMXGx8jJytLT1NXW19jZ2uLj5OXm5+jp6vLz9PX29/j5+v/bAEMAAgICAgICAwICAwUDAwMFBgUFBQUGCAYGBgYGCAoICAgICAgKCgoKCgoKCgwMDAwMDA4ODg4ODw8PDw8PDw8PD//bAEMBAgICBAQEBwQEBxALCQsQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEP/dAAQAAf/aAAwDAQACEQMRAD8A/Qf4A+FfC9/8CPhxfX2j2dxc3HhvR5JZZLeN3kd7OIszMVJLEnJJ5Jr1v/hCvBv/AEAbD/wFi/8Aia4P9nb/AJN++GX/AGLGi/8ApFFXsVfz+eof/9k=',
  'base64',
);

describe('assembleScanPdf', () => {
  it('rejects an empty page list', async () => {
    await assert.rejects(() => assembleScanPdf([]), /au moins une page/i);
  });

  it('builds a PDF File from one or more JPEG pages', async () => {
    const page = new Blob([TINY_JPEG], { type: 'image/jpeg' });
    const one = await assembleScanPdf([page]);
    assert.equal(one.file.type, 'application/pdf');
    assert.match(one.file.name, /^scan-\d{4}-\d{2}-\d{2}\.pdf$/);
    assert.ok(one.bytes.byteLength > 100);

    const two = await assembleScanPdf([page, page]);
    assert.ok(two.bytes.byteLength > one.bytes.byteLength);
  });
});
