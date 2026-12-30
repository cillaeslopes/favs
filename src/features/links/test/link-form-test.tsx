import AsyncStorage from '@react-native-async-storage/async-storage'
import {
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react-native'
import { router } from 'expo-router'
import { Alert, Keyboard } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'

import { Text } from '@/components/ui'
import {
  CollectionForm,
  CollectionsProvider,
  mockCollections,
  mockGroups,
} from '@/features/collections'
import { i18n } from '@/i18n'
import { isPlaceholderColor, palette } from '@/theme'

import { LinkForm } from '../components/link-form'
import { LinksProvider, useLinks } from '../hooks/use-links'
import { pickImageFromLibrary, storeLocalImage } from '../services/link-image'
import { captureView, cropSquare } from '../services/page-capture'
import type { SavedLink } from '../types'

const sampleCollections = { collections: mockCollections, groups: mockGroups }

jest.mock('../services/link-image', () => ({
  ...jest.requireActual('../services/link-image'),
  pickImageFromLibrary: jest.fn(),
  storeLocalImage: jest.fn(),
}))

jest.mock('../services/page-capture', () => ({
  ...jest.requireActual('../services/page-capture'),
  // Screenshot as soon as the page loads.
  SCREENSHOT_SETTLE_MS: 0,
  captureView: jest.fn(),
  cropSquare: jest.fn(),
}))

const pickImage = jest.mocked(pickImageFromLibrary)
const capture = jest.mocked(captureView)
const crop = jest.mocked(cropSquare)
const storeImage = jest.mocked(storeLocalImage)

const metrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 24, left: 0, right: 0, bottom: 16 },
}

const PAGE = `<head>
  <meta property="og:title" content="Designing calm interfaces">
  <meta property="og:image" content="/cover.png">
</head>`

function mockPage(html = PAGE) {
  return jest
    .spyOn(globalThis, 'fetch')
    .mockImplementation(
      async () =>
        new Response(html, { headers: { 'content-type': 'text/html' } })
    )
}

/** Shows the store's titles, to check what Save added. */
function SavedTitles() {
  const { links } = useLinks()
  return (
    <Text testID="saved-titles">{links.map(link => link.title).join('|')}</Text>
  )
}

async function renderForm(
  onSaved: (link: SavedLink) => void = jest.fn(),
  {
    link,
    links = [],
    withNewCollectionScreen = false,
    initialCollectionIds,
  }: {
    link?: SavedLink
    links?: SavedLink[]
    withNewCollectionScreen?: boolean
    initialCollectionIds?: string[]
  } = {}
) {
  await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <CollectionsProvider initialData={sampleCollections}>
        <LinksProvider initialLinks={links}>
          <LinkForm
            link={link}
            initialCollectionIds={initialCollectionIds}
            onSaved={onSaved}
          />
          <SavedTitles />
          {/* Stands in for the screen "New collection" navigates to (the push is mocked). */}
          {withNewCollectionScreen ?
            <CollectionForm onSaved={jest.fn()} />
          : null}
        </LinksProvider>
      </CollectionsProvider>
    </SafeAreaProvider>
  )
}

const urlField = () => screen.getByLabelText('Link')
const titleField = () => screen.getByLabelText('Title')
/** The loaded image; the star placeholder has the `-fallback` test id instead. */
const imagePreview = () => screen.queryByTestId('image-preview')
const imagePlaceholder = () => screen.queryByTestId('image-preview-fallback')

/** expo-image hands its source to the native view as `[{ uri }]`. */
function expectPreviewOf(uri: string) {
  expect(imagePreview()).toHaveProp('source', [{ uri }])
}

/** Types `value` into the link field one character at a time, like a keyboard. */
async function typeUrl(value: string) {
  for (let length = 1; length <= value.length; length++) {
    await fireEvent.changeText(urlField(), value.slice(0, length))
  }
}

async function enterUrl(
  value: string,
  leaveWith: 'blur' | 'submitEditing' = 'blur'
) {
  await fireEvent.changeText(urlField(), value)
  await fireEvent(urlField(), leaveWith)
}

describe('<LinkForm />', () => {
  beforeEach(async () => {
    await AsyncStorage.clear()
    await i18n.changeLanguage('en')
  })
  afterEach(() => jest.restoreAllMocks())

  it('loads the title and image when the link field loses focus', async () => {
    const fetch = mockPage()
    await renderForm()

    await enterUrl('example.com/calm')

    expect(fetch).toHaveBeenCalledWith(
      'https://example.com/calm',
      expect.anything()
    )
    expect(urlField().props.value).toBe('https://example.com/calm')
    await waitFor(() =>
      expect(titleField().props.value).toBe('Designing calm interfaces')
    )
    expect(imagePreview()).toBeTruthy()
  })

  it('loads as soon as a link is pasted, without leaving the field', async () => {
    const fetch = mockPage()
    await renderForm()

    await fireEvent.changeText(urlField(), 'https://example.com/calm')

    expect(fetch).toHaveBeenCalledWith(
      'https://example.com/calm',
      expect.anything()
    )
    await waitFor(() =>
      expect(titleField().props.value).toBe('Designing calm interfaces')
    )
    expect(imagePreview()).toBeTruthy()
  })

  it('waits for blur or submit while the link is typed', async () => {
    const fetch = mockPage()
    await renderForm()

    await typeUrl('example')
    // Keyboard shortcut keys insert a fragment, not a whole link.
    await fireEvent.changeText(urlField(), 'example.com')

    expect(fetch).not.toHaveBeenCalled()
  })

  it('shows no image until a link has loaded', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'))
    await renderForm()

    expect(imagePreview()).toBeNull()
    expect(imagePlaceholder()).toBeNull()
    expect(screen.queryByRole('button', { name: 'Change image' })).toBeNull()

    // Even a link whose details can't be loaded shows the star, so an image can be added.
    await enterUrl('example.com/calm')
    await screen.findByText(/Couldn't load the link details/)
    expect(imagePlaceholder()).toBeTruthy()
  })

  it('also loads when the link is submitted, and only once per link', async () => {
    const fetch = mockPage()
    await renderForm()

    await enterUrl('https://example.com/calm', 'submitEditing')
    await waitFor(() =>
      expect(titleField().props.value).toBe('Designing calm interfaces')
    )
    await fireEvent(urlField(), 'blur')

    expect(fetch).toHaveBeenCalledTimes(1)
  })

  it('saves the edited title with the page image', async () => {
    mockPage()
    const onSaved = jest.fn()
    await renderForm(onSaved)
    await enterUrl('example.com/calm')
    await waitFor(() =>
      expect(titleField().props.value).toBe('Designing calm interfaces')
    )

    await fireEvent.changeText(titleField(), 'My calm UI notes')
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))

    expect(onSaved).toHaveBeenCalledWith(
      expect.objectContaining({
        url: 'https://example.com/calm',
        title: 'My calm UI notes',
        imageUrl: 'https://example.com/cover.png',
        tags: [],
      })
    )
    expect(screen.getByTestId('saved-titles')).toHaveTextContent(
      'My calm UI notes'
    )
  })

  it('falls back to the link title when the title is emptied', async () => {
    mockPage()
    const onSaved = jest.fn()
    await renderForm(onSaved)
    await enterUrl('example.com/calm')
    await waitFor(() =>
      expect(titleField().props.value).toBe('Designing calm interfaces')
    )

    await fireEvent.changeText(titleField(), '   ')
    await fireEvent(titleField(), 'blur')
    expect(titleField().props.value).toBe('Designing calm interfaces')

    await fireEvent.changeText(titleField(), '')
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
    expect(onSaved).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Designing calm interfaces' })
    )
  })

  it('clears the title with its clear button, shown only while there is a title', async () => {
    mockPage()
    await renderForm()
    const clearButton = () =>
      screen.queryByRole('button', { name: 'Clear title' })
    expect(clearButton()).toBeNull()

    await enterUrl('example.com/calm')
    await waitFor(() =>
      expect(titleField().props.value).toBe('Designing calm interfaces')
    )
    await fireEvent.press(screen.getByRole('button', { name: 'Clear title' }))

    expect(titleField().props.value).toBe('')
    expect(clearButton()).toBeNull()
    // The page title is still what an empty title falls back to.
    expect(titleField().props.placeholder).toBe('Designing calm interfaces')
  })

  it('keeps a title the user typed when the page loads', async () => {
    mockPage()
    await renderForm()

    await fireEvent.changeText(titleField(), 'Typed first')
    await enterUrl('example.com/calm')

    await waitFor(() => expect(imagePreview()).toBeTruthy())
    expect(titleField().props.value).toBe('Typed first')
  })

  it('requires a title when the link has none', async () => {
    jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'))
    const onSaved = jest.fn()
    await renderForm(onSaved)
    await enterUrl('example.com/calm')
    await screen.findByText(/Couldn't load the link details/)

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))

    expect(screen.getByText('Add a title to save this link')).toBeTruthy()
    expect(onSaved).not.toHaveBeenCalled()

    await fireEvent.changeText(titleField(), 'Named by hand')
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
    expect(onSaved).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Named by hand' })
    )
  })

  it('hides the keyboard when Save is pressed', async () => {
    const dismiss = jest.spyOn(Keyboard, 'dismiss').mockImplementation(() => {})
    await renderForm()

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))

    expect(dismiss).toHaveBeenCalled()
  })

  it('rejects an invalid link without loading it', async () => {
    const fetch = mockPage()
    const onSaved = jest.fn()
    await renderForm(onSaved)

    await enterUrl('not a link')
    expect(
      screen.getByText('Enter a valid link, like example.com')
    ).toBeTruthy()

    await fireEvent.changeText(titleField(), 'Anything')
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
    expect(fetch).not.toHaveBeenCalled()
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('loads a link typed right before Save instead of saving it unseen', async () => {
    mockPage()
    const onSaved = jest.fn()
    await renderForm(onSaved)

    await typeUrl('example.com/calm')
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(titleField().props.value).toBe('Designing calm interfaces')
    )
    expect(onSaved).not.toHaveBeenCalled()
  })

  it('keeps the form and explains when storing fails', async () => {
    mockPage()
    jest
      .spyOn(AsyncStorage, 'setItem')
      .mockRejectedValueOnce(new Error('disk full'))
    const onSaved = jest.fn()
    await renderForm(onSaved)
    await enterUrl('example.com/calm')
    await waitFor(() =>
      expect(titleField().props.value).toBe('Designing calm interfaces')
    )

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))

    expect(
      await screen.findByText("Couldn't save the link. Try again.")
    ).toBeTruthy()
    expect(onSaved).not.toHaveBeenCalled()
    expect(titleField().props.value).toBe('Designing calm interfaces')

    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1))
    expect(screen.queryByText("Couldn't save the link. Try again.")).toBeNull()
  })

  describe('changing the image', () => {
    async function openImageSheet() {
      await fireEvent.press(
        screen.getByRole('button', { name: 'Change image' })
      )
    }

    /** Loads a page without an image, so the star placeholder is showing. */
    async function loadPageWithoutImage() {
      mockPage('<head><title>No image here</title></head>')
      await enterUrl('example.com/plain')
      await screen.findByRole('button', { name: 'Change image' })
    }

    it('uses an image link, and keeps it when the page loads', async () => {
      const onSaved = jest.fn()
      await renderForm(onSaved)
      await loadPageWithoutImage()

      await openImageSheet()
      await fireEvent.press(
        screen.getByRole('button', { name: 'Add a link image' })
      )
      await fireEvent.changeText(
        screen.getByLabelText('Image link'),
        'images.example.com/mine.jpg'
      )
      await fireEvent.press(
        screen.getByRole('button', { name: 'Use this image' })
      )

      expect(
        screen.queryByRole('button', { name: 'Use this image' })
      ).toBeNull()
      expectPreviewOf('https://images.example.com/mine.jpg')

      // A page with its own image doesn't replace the user's choice.
      mockPage()
      await enterUrl('example.com/calm')
      await waitFor(() =>
        expect(titleField().props.value).toBe('Designing calm interfaces')
      )
      expectPreviewOf('https://images.example.com/mine.jpg')

      await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
      await waitFor(() =>
        expect(onSaved).toHaveBeenCalledWith(
          expect.objectContaining({
            imageUrl: 'https://images.example.com/mine.jpg',
          })
        )
      )
    })

    it('hides the keyboard when an image link is submitted', async () => {
      const dismiss = jest
        .spyOn(Keyboard, 'dismiss')
        .mockImplementation(() => {})
      await renderForm()
      await loadPageWithoutImage()

      await openImageSheet()
      await fireEvent.press(
        screen.getByRole('button', { name: 'Add a link image' })
      )
      await fireEvent.press(
        screen.getByRole('button', { name: 'Use this image' })
      )

      expect(dismiss).toHaveBeenCalled()
    })

    it('rejects an invalid image link and keeps the sheet open', async () => {
      await renderForm()
      await loadPageWithoutImage()

      await openImageSheet()
      await fireEvent.press(
        screen.getByRole('button', { name: 'Add a link image' })
      )
      await fireEvent.changeText(
        screen.getByLabelText('Image link'),
        'not an image'
      )
      await fireEvent.press(
        screen.getByRole('button', { name: 'Use this image' })
      )

      expect(screen.getByText('Enter a valid image link')).toBeTruthy()
      expect(imagePlaceholder()).toBeTruthy()
    })

    it('uploads a photo from the device and stores a copy on save', async () => {
      mockPage()
      pickImage.mockResolvedValue('file:///cache/picked.jpg')
      storeImage.mockResolvedValue('file:///documents/link-images/kept.jpg')
      const onSaved = jest.fn()
      await renderForm(onSaved)
      await enterUrl('example.com/calm')
      await waitFor(() =>
        expect(titleField().props.value).toBe('Designing calm interfaces')
      )

      await openImageSheet()
      await fireEvent.press(
        screen.getByRole('button', { name: 'Upload an image' })
      )

      await waitFor(() => expectPreviewOf('file:///cache/picked.jpg'))
      expect(storeImage).not.toHaveBeenCalled()

      await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
      await waitFor(() =>
        expect(onSaved).toHaveBeenCalledWith(
          expect.objectContaining({
            imageUrl: 'file:///documents/link-images/kept.jpg',
          })
        )
      )
      expect(storeImage).toHaveBeenCalledWith('file:///cache/picked.jpg')
    })

    describe('screenshotting the page', () => {
      const webView = () => screen.getByTestId('page-capture-webview')
      const useCrop = () =>
        screen.getByRole('button', { name: 'Use this crop' })
      const layout = (width: number, height: number) => ({
        nativeEvent: { layout: { x: 0, y: 0, width, height } },
      })

      async function openScreenshot() {
        await openImageSheet()
        await fireEvent.press(
          screen.getByRole('button', { name: 'Screenshot the page' })
        )
      }

      /** The page fills a 300×600 frame and loads; the screenshot is taken right away. */
      async function loadAndShoot() {
        await fireEvent(
          screen.getByTestId('page-capture-frame'),
          'layout',
          layout(300, 600)
        )
        await fireEvent(webView(), 'loadEnd')
      }

      it('screenshots the page, crops a square and stores it on save', async () => {
        mockPage()
        capture.mockResolvedValue('file:///cache/shot.png')
        crop.mockResolvedValue('file:///cache/crop.jpg')
        storeImage.mockResolvedValue('file:///documents/link-images/crop.jpg')
        const onSaved = jest.fn()
        await renderForm(onSaved)
        await enterUrl('example.com/calm')
        await waitFor(() =>
          expect(titleField().props.value).toBe('Designing calm interfaces')
        )

        await openScreenshot()
        expect(webView()).toHaveProp('source', {
          uri: 'https://example.com/calm',
        })
        expect(
          screen.getByText('Taking a screenshot of the page…')
        ).toBeTruthy()
        await loadAndShoot()

        // The screenshot replaces the page, with the largest square at the top to start from.
        expect(await screen.findByText('Crop the screenshot')).toBeTruthy()
        expect(screen.queryByTestId('page-capture-webview')).toBeNull()
        await fireEvent(
          screen.getByTestId('crop-area'),
          'layout',
          layout(300, 500)
        )
        expect(screen.getByTestId('crop-image')).toHaveProp('source', [
          { uri: 'file:///cache/shot.png' },
        ])
        await fireEvent.press(useCrop())

        await waitFor(() => expectPreviewOf('file:///cache/crop.jpg'))
        // Shown at 250×500 to fit the area: the square is its full width.
        expect(crop).toHaveBeenCalledWith(
          'file:///cache/shot.png',
          { x: 0, y: 0, size: 250 },
          { width: 250, height: 500 }
        )
        expect(screen.queryByText('Crop the screenshot')).toBeNull()

        await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
        await waitFor(() =>
          expect(onSaved).toHaveBeenCalledWith(
            expect.objectContaining({
              imageUrl: 'file:///documents/link-images/crop.jpg',
            })
          )
        )
        expect(storeImage).toHaveBeenCalledWith('file:///cache/crop.jpg')
      })

      it('resizes the crop area with screen reader actions', async () => {
        capture.mockResolvedValue('file:///cache/shot.png')
        crop.mockResolvedValue('file:///cache/crop.jpg')
        await renderForm()
        await loadPageWithoutImage()
        await openScreenshot()
        await loadAndShoot()
        await fireEvent(
          await screen.findByTestId('crop-area'),
          'layout',
          layout(300, 600)
        )

        const area = screen.getByRole('adjustable', { name: 'Crop area' })
        await fireEvent(area, 'accessibilityAction', {
          nativeEvent: { actionName: 'decrement' },
        })
        await fireEvent(area, 'accessibilityAction', {
          nativeEvent: { actionName: 'moveDown' },
        })
        await fireEvent.press(useCrop())

        await waitFor(() =>
          expect(crop).toHaveBeenCalledWith(
            'file:///cache/shot.png',
            { x: 0, y: 27, size: 270 },
            { width: 300, height: 600 }
          )
        )
      })

      it('explains when the screenshot fails and takes it again', async () => {
        capture.mockRejectedValueOnce(new Error('no bitmap'))
        capture.mockResolvedValueOnce('file:///cache/shot.png')
        await renderForm()
        await loadPageWithoutImage()

        await openScreenshot()
        await loadAndShoot()
        expect(
          await screen.findByText("Couldn't take the screenshot. Try again.")
        ).toBeTruthy()

        await fireEvent.press(screen.getByRole('button', { name: 'Try again' }))
        await loadAndShoot()
        expect(await screen.findByText('Crop the screenshot')).toBeTruthy()
        expect(capture).toHaveBeenCalledTimes(2)
      })

      it('explains when the page does not open, and keeps the current image', async () => {
        await renderForm()
        await loadPageWithoutImage()

        await openScreenshot()
        await fireEvent(webView(), 'error')

        expect(screen.getByText(/Couldn't open the page/)).toBeTruthy()
        // The page is gone with the error: no screenshot of an error page.
        expect(screen.queryByTestId('page-capture-webview')).toBeNull()
        expect(capture).not.toHaveBeenCalled()
        await fireEvent.press(screen.getByRole('button', { name: 'Close' }))
        expect(screen.queryByText('Screenshot the page')).toBeNull()
        expect(imagePlaceholder()).toBeTruthy()
      })

      it('explains when cropping fails and lets the user try again', async () => {
        capture.mockResolvedValue('file:///cache/shot.png')
        crop.mockRejectedValueOnce(new Error('decode failed'))
        await renderForm()
        await loadPageWithoutImage()
        await openScreenshot()
        await loadAndShoot()
        await fireEvent(
          await screen.findByTestId('crop-area'),
          'layout',
          layout(300, 600)
        )

        await fireEvent.press(useCrop())

        expect(
          await screen.findByText("Couldn't crop the screenshot. Try again.")
        ).toBeTruthy()
        expect(useCrop()).toBeEnabled()
        expect(imagePlaceholder()).toBeTruthy()
      })
    })

    it('keeps the current image when the picker is cancelled', async () => {
      pickImage.mockResolvedValue(null)
      await renderForm()
      await loadPageWithoutImage()

      await openImageSheet()
      await fireEvent.press(
        screen.getByRole('button', { name: 'Upload an image' })
      )

      await waitFor(() => expect(pickImage).toHaveBeenCalled())
      expect(imagePlaceholder()).toBeTruthy()
    })

    it('explains when the photo picker fails', async () => {
      pickImage.mockRejectedValue(new Error('no activity'))
      const alert = jest.spyOn(Alert, 'alert').mockImplementation(() => {})
      await renderForm()
      await loadPageWithoutImage()

      await openImageSheet()
      await fireEvent.press(
        screen.getByRole('button', { name: 'Upload an image' })
      )

      await waitFor(() =>
        expect(alert).toHaveBeenCalledWith(
          "Couldn't open your photos. Try again."
        )
      )
    })

    it('removes the image, even when a page with an image loads later', async () => {
      mockPage()
      const onSaved = jest.fn()
      await renderForm(onSaved)
      await enterUrl('example.com/calm')
      await waitFor(() => expect(imagePreview()).toBeTruthy())

      await openImageSheet()
      await fireEvent.press(
        screen.getByRole('button', { name: 'Remove image' })
      )

      expect(screen.queryByRole('button', { name: 'Remove image' })).toBeNull()
      expect(imagePreview()).toBeNull()
      expect(imagePlaceholder()).toBeTruthy()

      await enterUrl('example.com/other')
      await waitFor(() =>
        expect(screen.queryByText('Loading the link details…')).toBeNull()
      )
      expect(imagePlaceholder()).toBeTruthy()

      await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
      await waitFor(() => expect(onSaved).toHaveBeenCalled())
      expect(onSaved.mock.calls[0][0].imageUrl).toBeUndefined()
    })

    it('offers to remove the image only when there is one', async () => {
      await renderForm()
      await loadPageWithoutImage()

      await openImageSheet()

      expect(
        screen.getByRole('button', { name: 'Upload an image' })
      ).toBeTruthy()
      expect(screen.queryByRole('button', { name: 'Remove image' })).toBeNull()
    })

    it('saves a star color when the link has no image', async () => {
      mockPage('<head><title>No image here</title></head>')
      const onSaved = jest.fn()
      await renderForm(onSaved)
      await enterUrl('example.com/plain')
      await waitFor(() =>
        expect(titleField().props.value).toBe('No image here')
      )

      await fireEvent.press(screen.getByRole('button', { name: 'Save' }))

      await waitFor(() => expect(onSaved).toHaveBeenCalled())
      const saved: SavedLink = onSaved.mock.calls[0][0]
      expect(saved.imageUrl).toBeUndefined()
      // Any color, as `#RRGGBB`.
      expect(isPlaceholderColor(saved.placeholderColor)).toBe(true)
    })
  })

  describe('editing a saved link', () => {
    const saved: SavedLink = {
      id: 'l1',
      title: 'My calm notes',
      url: 'https://example.com/calm',
      imageUrl: 'https://example.com/saved.png',
      placeholderColor: palette.teal,
      tags: ['design'],
      createdAt: '2026-11-20T09:00:00Z',
    }

    async function renderEdit(onSaved = jest.fn()) {
      await renderForm(onSaved, { link: saved, links: [saved] })
      return onSaved
    }

    it('starts with the saved values and image, without loading the page', async () => {
      const fetch = mockPage()
      await renderEdit()

      expect(urlField().props.value).toBe('https://example.com/calm')
      expect(titleField().props.value).toBe('My calm notes')
      expectPreviewOf('https://example.com/saved.png')
      await fireEvent(urlField(), 'blur')
      expect(fetch).not.toHaveBeenCalled()
    })

    it('saves changes in place, keeping id, tags and date', async () => {
      const onSaved = await renderEdit()

      await fireEvent.changeText(titleField(), 'Renamed')
      await fireEvent.press(screen.getByRole('button', { name: 'Save' }))

      await waitFor(() =>
        expect(onSaved).toHaveBeenCalledWith({ ...saved, title: 'Renamed' })
      )
      expect(screen.getByTestId('saved-titles')).toHaveTextContent('Renamed', {
        exact: true,
      })
    })

    it('falls back to the saved title when the title is emptied', async () => {
      await renderEdit()

      await fireEvent.changeText(titleField(), '')
      await fireEvent(titleField(), 'blur')

      expect(titleField().props.value).toBe('My calm notes')
    })

    it('follows a new page when the link changes and the title was untouched', async () => {
      mockPage()
      const onSaved = await renderEdit()

      await enterUrl('example.com/other')
      await waitFor(() =>
        expect(titleField().props.value).toBe('Designing calm interfaces')
      )
      expectPreviewOf('https://example.com/cover.png')

      await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
      await waitFor(() =>
        expect(onSaved).toHaveBeenCalledWith(
          expect.objectContaining({
            id: 'l1',
            url: 'https://example.com/other',
          })
        )
      )
    })

    it('shows the collections the link is in, and keeps them on save', async () => {
      const filed = { ...saved, collectionIds: ['c3', 'c2'] }
      const onSaved = jest.fn()
      await renderForm(onSaved, { link: filed, links: [filed] })

      expect(screen.getByText('Travel ideas')).toBeTruthy()
      expect(screen.getByText('Reading list')).toBeTruthy()

      await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
      await waitFor(() =>
        expect(onSaved).toHaveBeenCalledWith(
          expect.objectContaining({ collectionIds: ['c3', 'c2'] })
        )
      )
    })

    it('removes the link from a collection and a tag, applied on save', async () => {
      const filed = {
        ...saved,
        collectionIds: ['c2', 'c3'],
        tags: ['design', 'calm'],
      }
      const onSaved = jest.fn()
      await renderForm(onSaved, { link: filed, links: [filed] })

      await fireEvent.press(
        screen.getByRole('button', { name: 'Remove from Travel ideas' })
      )
      await fireEvent.press(
        screen.getByRole('button', { name: 'Remove design' })
      )

      expect(screen.queryByText('Travel ideas')).toBeNull()
      expect(screen.queryByText('design')).toBeNull()
      expect(screen.getByText('Reading list')).toBeTruthy()
      expect(screen.getByText('calm')).toBeTruthy()

      await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
      await waitFor(() =>
        expect(onSaved).toHaveBeenCalledWith(
          expect.objectContaining({ collectionIds: ['c3'], tags: ['calm'] })
        )
      )
    })

    it('does not copy the saved image again', async () => {
      const local = {
        ...saved,
        imageUrl: 'file:///documents/link-images/kept.jpg',
      }
      const onSaved = jest.fn()
      await renderForm(onSaved, { link: local, links: [local] })

      await fireEvent.press(screen.getByRole('button', { name: 'Save' }))

      await waitFor(() => expect(onSaved).toHaveBeenCalled())
      expect(storeImage).not.toHaveBeenCalled()
    })
  })

  it('adds a collection created from the picker to the link before saving', async () => {
    jest.spyOn(router, 'push').mockImplementation(() => {})
    mockPage()
    const onSaved = jest.fn()
    await renderForm(onSaved, { withNewCollectionScreen: true })
    await enterUrl('example.com/calm')
    await waitFor(() =>
      expect(titleField().props.value).toBe('Designing calm interfaces')
    )

    await fireEvent.press(
      screen.getByRole('button', { name: 'Add to collection' })
    )
    await fireEvent.press(
      screen.getByRole('button', { name: 'New collection' })
    )
    await fireEvent.changeText(screen.getByLabelText('Name'), 'Podcasts')
    await fireEvent.press(
      screen.getByRole('button', { name: 'Create collection' })
    )

    expect(
      await screen.findByRole('button', { name: 'Remove from Podcasts' })
    ).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() => expect(onSaved).toHaveBeenCalled())
    expect(onSaved.mock.calls[0][0].collectionIds).toHaveLength(1)
  })

  it('starts in the collection it was opened from, and saves the link there', async () => {
    mockPage()
    const onSaved = jest.fn()
    await renderForm(onSaved, { initialCollectionIds: ['c1'] })

    // Already selected: its chip shows, and it can still be removed.
    expect(
      screen.getByRole('button', { name: 'Remove from Recipes to try' })
    ).toBeTruthy()
    await enterUrl('example.com/calm')
    await waitFor(() =>
      expect(titleField().props.value).toBe('Designing calm interfaces')
    )
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))

    await waitFor(() =>
      expect(onSaved).toHaveBeenCalledWith(
        expect.objectContaining({ collectionIds: ['c1'] })
      )
    )
  })

  it('chooses collections before saving, and saves them with the link', async () => {
    mockPage()
    const onSaved = jest.fn()
    await renderForm(onSaved)
    await enterUrl('example.com/calm')
    await waitFor(() =>
      expect(titleField().props.value).toBe('Designing calm interfaces')
    )

    await fireEvent.press(
      screen.getByRole('button', { name: 'Add to collection' })
    )
    await fireEvent.press(
      screen.getByRole('checkbox', { name: 'Reading list' })
    )
    await fireEvent.press(
      screen.getByRole('checkbox', { name: 'Recipes to try' })
    )
    await fireEvent.press(screen.getByRole('button', { name: 'Done' }))

    expect(screen.getByText('Recipes to try')).toBeTruthy()
    expect(screen.getByText('Reading list')).toBeTruthy()
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
    await waitFor(() =>
      expect(onSaved).toHaveBeenCalledWith(
        expect.objectContaining({ collectionIds: ['c1', 'c3'] })
      )
    )
  })

  describe('tags', () => {
    const tagged = (id: string, tags: string[]): SavedLink => ({
      id,
      title: id,
      url: `https://example.com/${id}`,
      tags,
      createdAt: '2026-11-01T00:00:00Z',
    })
    const existing = [
      tagged('a', ['recipes', 'baking']),
      tagged('b', ['recipes', 'reading']),
      tagged('c', ['travel']),
    ]

    async function openTags(onSaved = jest.fn()) {
      mockPage()
      await renderForm(onSaved, { links: existing })
      await enterUrl('example.com/calm')
      await waitFor(() =>
        expect(titleField().props.value).toBe('Designing calm interfaces')
      )
      await fireEvent.press(screen.getByRole('button', { name: 'Add tags' }))
      return onSaved
    }

    const tagField = () => screen.getByLabelText('Add a tag')

    it('suggests the most used tags before anything is typed', async () => {
      await openTags()

      expect(screen.getByText('No tags yet.')).toBeTruthy()
      expect(screen.getByRole('button', { name: 'recipes' })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'travel' })).toBeTruthy()
    })

    it('autocompletes from the tags already in use', async () => {
      await openTags()

      await fireEvent.changeText(tagField(), 'Re')
      expect(screen.getByRole('button', { name: 'recipes' })).toBeTruthy()
      expect(screen.getByRole('button', { name: 'reading' })).toBeTruthy()
      expect(screen.queryByRole('button', { name: 'travel' })).toBeNull()

      await fireEvent.press(screen.getByRole('button', { name: 'recipes' }))

      expect(
        screen.getByRole('button', { name: 'Remove recipes' })
      ).toBeTruthy()
      expect(tagField().props.value).toBe('')
      expect(screen.queryByRole('button', { name: 'recipes' })).toBeNull()
    })

    it('adds new tags with Enter, a comma or the "Add" suggestion', async () => {
      await openTags()

      await fireEvent.changeText(tagField(), 'calm')
      await fireEvent(tagField(), 'submitEditing')
      await fireEvent.changeText(tagField(), 'ux, ')
      await fireEvent.changeText(tagField(), '#ideas')
      await fireEvent.press(screen.getByRole('button', { name: 'Add “ideas”' }))

      for (const tag of ['calm', 'ux', 'ideas']) {
        expect(
          screen.getByRole('button', { name: `Remove ${tag}` })
        ).toBeTruthy()
      }
    })

    it('reuses the spelling of a tag in use', async () => {
      await openTags()

      await fireEvent.changeText(tagField(), 'RECIPES')
      expect(screen.queryByRole('button', { name: 'Add “RECIPES”' })).toBeNull()
      await fireEvent(tagField(), 'submitEditing')

      expect(
        screen.getByRole('button', { name: 'Remove recipes' })
      ).toBeTruthy()
    })

    it('saves the tags with the link, including one still being typed', async () => {
      const onSaved = await openTags()

      await fireEvent.press(screen.getByRole('button', { name: 'travel' }))
      await fireEvent.changeText(tagField(), 'beach')
      await fireEvent.press(screen.getByRole('button', { name: 'Done' }))

      expect(screen.getByText('travel')).toBeTruthy()
      expect(screen.getByText('beach')).toBeTruthy()
      await fireEvent.press(screen.getByRole('button', { name: 'Save' }))
      await waitFor(() =>
        expect(onSaved).toHaveBeenCalledWith(
          expect.objectContaining({ tags: ['travel', 'beach'] })
        )
      )
    })

    it('removes a tag', async () => {
      await openTags()
      await fireEvent.press(screen.getByRole('button', { name: 'recipes' }))

      await fireEvent.press(
        screen.getByRole('button', { name: 'Remove recipes' })
      )

      expect(
        screen.queryByRole('button', { name: 'Remove recipes' })
      ).toBeNull()
      expect(screen.getByText('No tags yet.')).toBeTruthy()
    })

    it('changes nothing when closed without Done', async () => {
      await openTags()
      await fireEvent.press(screen.getByRole('button', { name: 'recipes' }))

      await fireEvent.press(
        screen.getByRole('button', {
          name: 'Close',
          includeHiddenElements: true,
        })
      )

      expect(screen.queryByText('recipes')).toBeNull()
    })
  })
})
