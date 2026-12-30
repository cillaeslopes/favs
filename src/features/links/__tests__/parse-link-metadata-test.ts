import { parseLinkMetadata } from '../services/parse-link-metadata'

const pageUrl = 'https://example.com/articles/calm'

describe('parseLinkMetadata', () => {
  it('prefers Open Graph over Twitter cards and <title>', () => {
    const html = `<html><head>
      <title>Plain title</title>
      <meta name="twitter:title" content="Twitter title">
      <meta property="og:title" content="OG title" />
      <meta name="twitter:image" content="https://example.com/twitter.png">
      <meta property="og:image" content="https://example.com/og.png">
    </head><body></body></html>`

    expect(parseLinkMetadata(html, pageUrl)).toEqual({
      title: 'OG title',
      imageUrl: 'https://example.com/og.png',
    })
  })

  it('falls back to Twitter cards, then to <title>', () => {
    expect(
      parseLinkMetadata(
        `<head><meta name="twitter:title" content="Tw"><meta name="twitter:image:src" content="/t.png"></head>`,
        pageUrl
      )
    ).toEqual({ title: 'Tw', imageUrl: 'https://example.com/t.png' })

    expect(
      parseLinkMetadata(
        '<head><title>\n  Just a   title\n</title></head>',
        pageUrl
      )
    ).toEqual({
      title: 'Just a title',
    })
  })

  it('reads attributes in any order, quoting and case', () => {
    const html = `<HEAD><META CONTENT='Single quoted' PROPERTY='OG:TITLE'><meta content=img.png property=og:image></HEAD>`

    expect(parseLinkMetadata(html, pageUrl)).toEqual({
      title: 'Single quoted',
      imageUrl: 'https://example.com/articles/img.png',
    })
  })

  it('decodes HTML entities', () => {
    const html = `<head><meta property="og:title" content="Tom &amp; Jerry&#39;s &quot;best&quot; &#x2014; caf&eacute;"></head>`

    expect(parseLinkMetadata(html, pageUrl).title).toBe(
      'Tom & Jerry\'s "best" — caf&eacute;'
    )
  })

  it('skips empty and non-web values', () => {
    const html = `<head>
      <meta property="og:title" content="  ">
      <meta property="og:image" content="data:image/png;base64,AAAA">
      <meta property="og:image:secure_url" content="https://example.com/secure.png">
      <title>Real title</title>
    </head>`

    expect(parseLinkMetadata(html, pageUrl)).toEqual({
      title: 'Real title',
      imageUrl: 'https://example.com/secure.png',
    })
  })

  it('ignores tags in the body and returns nothing when there is no metadata', () => {
    const html =
      '<head></head><body><title>Not this</title><meta property="og:title" content="x">'

    expect(parseLinkMetadata(html, pageUrl)).toEqual({})
  })
})
