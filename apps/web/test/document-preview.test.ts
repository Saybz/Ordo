import assert from 'node:assert/strict';
import test from 'node:test';
import {
  clampPreviewPage,
  clampZoom,
  documentPageHref,
  fileKindLabel,
  formatFileSize,
  leadingPage,
  liftTransform,
  orderAlertesForPage,
  pagesToDraw,
  pdfIsOpen,
  previewKind,
  readingFrameWidth,
  requestedPreviewPage,
  stepZoom,
} from '../lib/document-preview.ts';

test('a PDF is paged and an image is shown as itself', () => {
  assert.equal(previewKind('application/pdf'), 'pdf');
  assert.equal(previewKind('image/png'), 'image');
  assert.equal(previewKind('image/jpeg'), 'image');
  assert.equal(previewKind('image/webp'), 'image');
  assert.equal(previewKind('text/plain'), 'unsupported');
});

test('an alert page opens that page, and a bad query starts at 1', () => {
  assert.equal(documentPageHref('doc-1', 2), '/documents/doc-1?page=2');
  assert.equal(requestedPreviewPage('2'), 2);
  assert.equal(requestedPreviewPage(null), 1);
  assert.equal(requestedPreviewPage('0'), 1);
  assert.equal(requestedPreviewPage('page'), 1);
});

test('a page past the end stays on the last page', () => {
  assert.equal(clampPreviewPage(99, 7), 7);
  assert.equal(clampPreviewPage(3, 7), 3);
});

test('a PDF reads as PDF and a photo as Image', () => {
  assert.equal(fileKindLabel('application/pdf'), 'PDF');
  assert.equal(fileKindLabel('image/jpeg'), 'Image');
  assert.equal(fileKindLabel('text/plain'), 'Fichier');
});

test('file size uses o / Ko / Mo', () => {
  assert.equal(formatFileSize(500), '500 o');
  assert.equal(formatFileSize(2048), '2 Ko');
  assert.equal(formatFileSize(6.7 * 1024 * 1024), '6.7 Mo');
});

test('zoom steps stay between fit and four times', () => {
  assert.equal(stepZoom(1, 1), 1.5);
  assert.equal(stepZoom(1.2, 1), 1.5);
  assert.equal(stepZoom(4, 1), 4);
  assert.equal(stepZoom(1.5, -1), 1);
  assert.equal(clampZoom(9), 4);
  assert.equal(clampZoom(0.2), 1);
});

test('the reading frame grows a little and stays off the screen edge', () => {
  assert.equal(readingFrameWidth(768, 1280), 829);
  assert.equal(readingFrameWidth(768, 1920), 829);
  assert.equal(readingFrameWidth(343, 375), 343);
  assert.equal(readingFrameWidth(900, 1000), 900);
});

test('the lift parks the resting sheet on the sheet that was touched', () => {
  const move = liftTransform(
    { left: 100, top: 200, width: 400, height: 500 },
    { left: 300, top: 80, width: 500, height: 625 },
  );
  assert.equal(move.scale, 0.8);
  assert.equal(move.x, -250);
  assert.equal(move.y, 57.5);
});

test('a destroyed PDF is not drawn', () => {
  assert.equal(pdfIsOpen({ loadingTask: { destroyed: false } }), true);
  assert.equal(pdfIsOpen({ loadingTask: { destroyed: true } }), false);
});

test('only the visible page and its neighbours are drawn', () => {
  assert.deepEqual(pagesToDraw(1, 11), [1, 2]);
  assert.deepEqual(pagesToDraw(5, 11), [4, 5, 6]);
  assert.deepEqual(pagesToDraw(11, 11), [10, 11]);
  assert.deepEqual(pagesToDraw(0, 0), []);
});

test('the page filling the frame leads', () => {
  assert.equal(
    leadingPage(
      [
        [1, 0.1],
        [2, 0.8],
        [3, 0.2],
      ],
      1,
    ),
    2,
  );
  assert.equal(leadingPage([], 4), 4);
});

test('the alert on the open page comes first', () => {
  const ordered = orderAlertesForPage(
    [
      { page: 1, priority: 'urgente', id: 'other' },
      { page: 2, priority: 'a_noter', id: 'note' },
      { page: 2, priority: 'urgente', id: 'here' },
    ],
    2,
  );
  assert.deepEqual(
    ordered.map((alerte) => alerte.id),
    ['here', 'note', 'other'],
  );
});
