import { describe, expect, it } from 'vitest';
import { assetsForAccount, type LibraryAsset } from './library.ts';

function asset(overrides: Partial<LibraryAsset>): LibraryAsset {
  return {
    id: 'asset_1',
    name: 'WIN_20260706_12_33_33.jpg',
    kind: 'image',
    mime: 'image/jpeg',
    size: 312 * 1024,
    dataUrl: 'data:image/jpeg;base64,abc',
    createdAt: '2026-11-23T10:00:00.000Z',
    ...overrides,
  };
}

describe('library account scoping', () => {
  it('hides legacy assets that predate a newly created account', () => {
    const { visible, claim } = assetsForAccount(
      [asset({})],
      'new-account',
      '2026-12-06T03:00:00.000Z',
    );
    expect(visible).toHaveLength(0);
    expect(claim).toHaveLength(0);
  });

  it('lets the older account claim a legacy asset uploaded after it was created', () => {
    const { visible, claim } = assetsForAccount(
      [asset({})],
      'old-account',
      '2026-11-14T10:37:30.000Z',
    );
    expect(visible).toHaveLength(1);
    expect(claim).toHaveLength(1);
    expect(visible[0].ownerId).toBe('old-account');
  });

  it('never shows another account\'s owned asset', () => {
    const { visible } = assetsForAccount(
      [asset({ ownerId: 'old-account' })],
      'new-account',
      '2026-12-06T03:00:00.000Z',
    );
    expect(visible).toHaveLength(0);
  });

  it('shows owned assets to their account and sorts newest first', () => {
    const { visible } = assetsForAccount(
      [
        asset({ id: 'older', ownerId: 'me', createdAt: '2026-12-01T10:00:00.000Z' }),
        asset({ id: 'newer', ownerId: 'me', createdAt: '2026-12-02T10:00:00.000Z' }),
        asset({ id: 'theirs', ownerId: 'other', createdAt: '2026-12-03T10:00:00.000Z' }),
      ],
      'me',
      '2026-11-01T10:00:00.000Z',
    );
    expect(visible.map((item) => item.id)).toEqual(['newer', 'older']);
  });
});
