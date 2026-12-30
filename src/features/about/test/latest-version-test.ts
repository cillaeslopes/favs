import { getUpdateStatus, parseLatestVersion } from '../services/latest-version'

const latest = {
  name: '1.0.0',
  build: 3,
  url: 'https://expo.dev/artifacts/eas/app.apk',
}

describe('parseLatestVersion', () => {
  it('reads a well-formed file', () => {
    expect(
      parseLatestVersion({ version: '1.0.0', build: 3, url: latest.url })
    ).toEqual(latest)
  })

  it.each([
    ['not an object', 'latest'],
    ['null', null],
    ['no version', { build: 3, url: latest.url }],
    ['a blank version', { version: ' ', build: 3, url: latest.url }],
    ['a build as text', { version: '1.0.0', build: '3', url: latest.url }],
    ['a fractional build', { version: '1.0.0', build: 2.5, url: latest.url }],
    ['a zero build', { version: '1.0.0', build: 0, url: latest.url }],
    [
      'a non-https link',
      { version: '1.0.0', build: 3, url: 'http://example.com/app.apk' },
    ],
  ])('rejects %s', (_case, value) => {
    expect(parseLatestVersion(value)).toBeNull()
  })
})

describe('getUpdateStatus', () => {
  it('is outdated when a newer build exists', () => {
    expect(getUpdateStatus({ name: '1.0.0', build: 2 }, latest)).toBe(
      'outdated'
    )
  })

  it('is latest on the same or a newer build, whatever the names', () => {
    expect(getUpdateStatus({ name: '1.0.0', build: 3 }, latest)).toBe('latest')
    expect(getUpdateStatus({ name: '0.9.0', build: 4 }, latest)).toBe('latest')
  })

  it('is unknown without an installed build (Expo Go)', () => {
    expect(getUpdateStatus({ name: '1.0.0', build: null }, latest)).toBe(
      'unknown'
    )
  })
})
