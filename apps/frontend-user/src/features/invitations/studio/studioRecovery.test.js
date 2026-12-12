import { expect, it } from 'vitest';
import { readStudioRecovery, recoveryDownloadValue, writeStudioRecovery, studioRecoveryAuthority } from './studioRecovery';

it('does not checkpoint signed resources or reuse a draft after the revision changes', () => {
  const base = { id: 15, revision: 'fixture-1' };
  expect(writeStudioRecovery('signed', base, { coverUrl: 'https://example.test/image.jpg?X-Amz-Signature=fixture' })).toBe(false);
  expect(sessionStorage.getItem('signed')).toBeNull();
  expect(writeStudioRecovery('revision', base, { title: 'Local draft' })).toBe(true);
  expect(readStudioRecovery('revision', { ...base, revision: 'fixture-2' })).toMatchObject({ compatible: false });
  sessionStorage.removeItem('revision');
});

it('recovers only a matching base, preserves unknown JSON and never stores a password', () => {
  sessionStorage.clear();
  const base = { title: 'Original', accessPassword: 'private' };
  writeStudioRecovery('test', base, { ...base, title: 'Edited', future: { nested: [1,2] } });
  expect(sessionStorage.getItem('test')).not.toContain('private');
  const draft = readStudioRecovery('test', base);
  expect(draft.compatible).toBe(true);
  expect(JSON.parse(draft.value).future).toEqual({ nested: [1,2] });
  expect(readStudioRecovery('test', { title: 'New server version' }).compatible).toBe(false);
  writeStudioRecovery('test', base, base);
  expect(readStudioRecovery('test', base)).toBeNull();
});
it('rejects corrupt, oversized and inline media recovery; storage errors do not change the payload', () => {
  sessionStorage.clear();
  sessionStorage.setItem('broken', '{');
  expect(readStudioRecovery('broken', {})).toBeNull();
  writeStudioRecovery('image', {}, { image: 'data:image/png;base64,abc' });
  expect(sessionStorage.getItem('image')).toBeNull();
  const payload = { title: 'Keep me', accessPassword: 'private' };
  expect(() => writeStudioRecovery('blocked', {}, payload, { setItem() { throw new Error('blocked'); } })).toThrow('blocked');
  expect(payload.accessPassword).toBe('private');
});
it('compares the persisted authority rather than a regenerated editor calendar UID', () => {
  const server = {id:101, title:'Original', contentJson:'{}', media:{photos:[]}};
  const base = studioRecoveryAuthority(server);
  writeStudioRecovery('authority', base, {title:'Unsaved', calendarUid:'generated-once'});
  expect(readStudioRecovery('authority', studioRecoveryAuthority({...server,media:{photos:[]}})).compatible).toBe(true);
  expect(readStudioRecovery('authority', studioRecoveryAuthority({...server,title:'A newer server edit'})).compatible).toBe(false);
  expect(studioRecoveryAuthority({...server,updatedAt:'revision-2'})).toEqual({id:101,revision:'revision-2',media:{photos:[]}});
  expect(readStudioRecovery('authority', studioRecoveryAuthority({...server,media:{photos:[{id:9}]}})).compatible).toBe(false);
});

it('redacts passwords and temporary previews from downloaded drafts while preserving stored content', () => {
  const source = {
    accessPassword: 'guest-secret',
    coverImage: 'blob:preview',
    contentJson: JSON.stringify({ nested: { accessPassword: 'private', image: 'data:image/png,abc' }, text: 'Invitation message' }),
    unknown: { customLayout: [1, 2], permanentImage: '/uploads/image.webp' },
  };
  const download = JSON.parse(recoveryDownloadValue(source));
  expect(download).not.toHaveProperty('accessPassword');
  expect(download).not.toHaveProperty('coverImage');
  expect(download.unknown).toEqual(source.unknown);
  expect(JSON.parse(download.contentJson)).toEqual({ nested: {}, text: 'Invitation message' });
  expect(source.accessPassword).toBe('guest-secret');
});
