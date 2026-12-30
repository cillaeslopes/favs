// Lucide's icon font (see `FontFamily.icons`): every icon is a character of one font file.
// These are its name tables.
import codepoints from 'lucide-static/font/codepoints.json'
import iconTags from 'lucide-static/tags.json'

/** Any icon in Lucide's font (`folder`, `paw-print`…). Only the lists below use it directly. */
type LucideIconName = keyof typeof iconTags

/**
 * The icons users can pick for a collection, in groups of related icons: the picker's sheet shows
 * them in this order, under each group's title. Edit these lists to change what's offered:
 *
 * 1. Add the icon's Lucide name (as on https://lucide.dev/icons, e.g. `paw-print`) to a group.
 *    Unknown names are a type error, and an icon belongs to one group only (a test checks it).
 * 2. Give it a name in every language: `icons.<name>` in `locales/<lang>/collections.json`
 *    (a test checks it). Screen readers say it and search matches it, with Lucide's keywords.
 *
 * A new group needs a title in every language too: `iconGroups.<id>`. The first group is the
 * form's row under the search (`MAIN_COLLECTION_ICONS`).
 *
 * Removing an icon is safe: collections that use it get the folder icon when they're loaded or
 * imported (see `toCollectionIcon`), and drawing an unknown icon draws a folder too.
 */
export const COLLECTION_ICON_GROUPS = [
  {
    id: 'main',
    icons: ['folder', 'heart', 'star', 'sparkles', 'lightbulb'],
  },
  {
    id: 'favorites',
    icons: [
      'folder-open',
      'folders',
      'folder-heart',
      'folder-archive',
      'sparkle',
      'wand-sparkles',
      'star-half',
      'heart-handshake',
    ],
  },
  {
    id: 'organizing',
    icons: [
      'link',
      'link-2',
      'external-link',
      'bookmark',
      'save',
      'archive',
      'download',
      'cloud-download',
      'inbox',
      'tag',
      'tags',
      'ticket',
      'tickets',
      'pin',
      'list',
      'list-checks',
      'list-todo',
      'list-ordered',
      'clipboard-list',
      'square-check',
      'sticky-note',
      'sticky-notes',
    ],
  },
  {
    id: 'documents',
    icons: [
      'file',
      'file-text',
      'files',
      'file-image',
      'notebook',
      'notebook-pen',
      'notepad-text',
      'scroll',
      'scroll-text',
      'clipboard',
      'clipboard-pen',
      'pencil',
      'pencil-line',
      'pen',
      'pen-line',
      'pen-tool',
      'highlighter',
      'eraser',
      'signature',
      'feather',
      'type',
      'languages',
      'spell-check',
    ],
  },
  {
    id: 'messages',
    icons: [
      'mail',
      'mails',
      'mail-open',
      'mailbox',
      'send',
      'message-circle',
      'message-square',
      'messages-square',
    ],
  },
  {
    id: 'information',
    icons: [
      'info',
      'badge-info',
      'circle-question-mark',
      'megaphone',
      'newspaper',
      'presentation',
      'rss',
      'radio-tower',
      'signpost',
      'search',
      'monitor-play',
      'at-sign',
    ],
  },
  {
    id: 'planning',
    icons: [
      'calendar',
      'calendar-days',
      'calendar-heart',
      'calendar-clock',
      'calendar-check',
      'calendars',
      'clock',
      'alarm-clock',
      'hourglass',
      'timer',
    ],
  },
  {
    id: 'secrets',
    icons: [
      'lock',
      'lock-keyhole',
      'lock-open',
      'key',
      'key-round',
      'vault',
      'shield',
      'shield-lock',
      'eye-off',
      'eye-closed',
      'fingerprint-pattern',
      'scan-face',
      'venetian-mask',
      'hat-glasses',
      'ghost',
      'user-lock',
      'folder-lock',
      'book-lock',
      'door-closed-locked',
    ],
  },
  {
    id: 'technology',
    icons: [
      'settings',
      'settings-2',
      'cog',
      'sliders-horizontal',
      'bot',
      'bot-message-square',
      'cpu',
      'cpu-ai',
      'robot-arm',
      'robot-vacuum',
      'brain-circuit',
      'laptop',
      'smartphone',
      'monitor',
    ],
  },
  {
    id: 'people',
    icons: [
      'user',
      'users',
      'user-round',
      'users-round',
      'contact',
      'contact-round',
      'person-standing',
      'circle-person-arms-spread',
      'hand-heart',
      'house-heart',
      'baby',
      'milk',
      'toy-brick',
      'blocks',
    ],
  },
  {
    id: 'home',
    icons: [
      'house',
      'houses',
      'building',
      'building-complex',
      'warehouse',
      'lighthouse',
      'sofa',
      'armchair',
      'bed',
      'bath',
      'lamp',
      'lamp-desk',
      'lamp-ceiling',
      'lamp-floor',
    ],
  },
  {
    id: 'travel',
    icons: [
      'map-pin',
      'map-pinned',
      'map',
      'compass',
      'globe',
      'navigation',
      'plane',
      'plane-takeoff',
      'plane-landing',
      'tickets-plane',
      'luggage',
      'backpack',
      'briefcase',
      'hotel',
      'tent',
      'tent-tree',
      'caravan',
      'tree-palm',
      'umbrella',
      'mountain',
      'mountain-snow',
    ],
  },
  {
    id: 'transport',
    icons: [
      'car',
      'car-front',
      'bus',
      'train-front',
      'ship',
      'sailboat',
      'motorbike',
      'car-taxi-front',
      'bus-front',
      'train-high-speed',
      'tram-front',
      'truck',
      'van',
      'scooter',
      'helicopter',
      'fuel',
      'ev-charger',
      'road',
      'route',
      'parking-meter',
      'steering-wheel',
      'cable-car',
      'anchor',
    ],
  },
  {
    id: 'shopping',
    icons: [
      'shopping-cart',
      'shopping-bag',
      'shopping-basket',
      'store',
      'paper-bag',
      'receipt',
      'barcode',
      'scan-barcode',
      'qr-code',
      'percent',
      'badge-percent',
      'ticket-percent',
      'box',
      'boxes',
    ],
  },
  {
    id: 'money',
    icons: [
      'wallet',
      'wallet-cards',
      'wallet-minimal',
      'credit-card',
      'banknote',
      'coins',
      'hand-coins',
      'piggy-bank',
      'landmark',
      'dollar-sign',
      'euro',
      'pound-sterling',
      'japanese-yen',
      'indian-rupee',
      'swiss-franc',
      'currency',
      'circle-dollar-sign',
      'bitcoin',
      'badge-dollar-sign',
      'banknote-arrow-up',
      'banknote-arrow-down',
      'chart-line',
      'chart-candlestick',
      'chart-pie',
      'chart-column',
      'trending-up',
      'trending-down',
      'receipt-text',
      'calculator',
    ],
  },
  {
    id: 'clothing',
    icons: [
      'shirt',
      'jacket',
      'cap',
      'sport-shoe',
      'handbag',
      'glasses',
      'watch',
      'gem',
      'perfume-bottle',
      'parasol',
      'washing-machine',
    ],
  },
  {
    id: 'gifts',
    icons: [
      'gift',
      'package',
      'package-open',
      'party-popper',
      'balloon',
      'hot-air-balloon',
      'ribbon',
      'award',
      'crown',
    ],
  },
  {
    id: 'health',
    icons: [
      'heart-pulse',
      'activity',
      'stethoscope',
      'pill',
      'pill-bottle',
      'syringe',
      'hospital',
      'bandage',
      'thermometer',
      'cross',
      'apple',
      'salad',
      'brain',
      'toothbrush',
      'ambulance',
      'briefcase-medical',
      'eye',
      'ear',
      'accessibility',
      'weight',
      'droplet',
      'moon',
      'shield-plus',
    ],
  },
  {
    id: 'cooking',
    icons: [
      'chef-hat',
      'cooking-pot',
      'utensils',
      'utensils-crossed',
      'soup',
      'pizza',
      'sandwich',
      'hamburger',
      'croissant',
      'cake',
      'cake-slice',
      'cupcake',
      'cookie',
      'donut',
      'ice-cream-cone',
      'dessert',
      'candy',
      'egg-fried',
      'beef',
      'drumstick',
      'ham',
      'carrot',
      'cherry',
      'grape',
      'citrus',
      'wheat',
      'vegan',
      'bowl-chopsticks',
      'popcorn',
      'coffee',
      'cup-soda',
      'glass-water',
      'wine',
      'beer',
      'martini',
      'microwave',
      'refrigerator',
    ],
  },
  {
    id: 'art',
    icons: [
      'palette',
      'paintbrush',
      'brush',
      'paint-roller',
      'paint-bucket',
      'swatch-book',
      'frame',
      'scissors',
      'spool',
      'amphora',
      'ruler',
      'pencil-ruler',
      'drama',
      'theater',
      'spray-can',
      'shapes',
      'drafting-compass',
      'origami',
    ],
  },
  {
    id: 'construction',
    icons: [
      'construction',
      'hard-hat',
      'traffic-cone',
      'brick-wall',
      'hammer',
      'wrench',
      'drill',
      'axe',
      'shovel',
      'pickaxe',
      'screwdriver',
      'toolbox',
      'tool-case',
      'nut',
      'bolt',
      'mound-shovel',
      'forklift',
      'tractor',
      'fence',
      'plug',
    ],
  },
  {
    id: 'photos',
    icons: [
      'camera',
      'aperture',
      'image',
      'images',
      'film',
      'clapperboard',
      'video',
      'tv',
      'projector',
    ],
  },
  {
    id: 'books',
    icons: [
      'book',
      'book-open',
      'book-open-text',
      'book-heart',
      'book-text',
      'book-bookmark',
      'library',
      'library-big',
      'graduation-cap',
      'school',
    ],
  },
  {
    id: 'music',
    icons: [
      'eighth-notes',
      'eighth-note',
      'half-note',
      'sixteenth-notes',
      'headphones',
      'disc-3',
      'disc-album',
      'radio',
      'mic',
      'mic-vocal',
      'mic-signal',
      'speaker',
      'audio-lines',
      'list-music',
      'guitar',
      'guitar-electric',
      'piano',
      'keyboard-music',
      'drum',
      'metronome',
    ],
  },
  {
    id: 'games',
    icons: [
      'gamepad-2',
      'gamepad',
      'joystick',
      'dices',
      'dice-5',
      'puzzle',
      'swords',
      'chess-knight',
      'chess-king',
      'spade',
      'club',
      'diamond',
      'playing-cards',
    ],
  },
  {
    id: 'sports',
    icons: [
      'trophy',
      'medal',
      'dumbbell',
      'biceps-flexed',
      'volleyball',
      'basketball',
      'football',
      'baseball',
      'tennis-ball',
      'table-tennis',
      'golf-ball',
      'rugby-ball',
      'beach-ball',
      'goal',
      'footprints',
      'bike',
      'ice-skate',
      'waves-ladder',
      'target',
      'flag',
    ],
  },
  {
    id: 'animals',
    icons: [
      'paw-print',
      'cat',
      'dog',
      'bird',
      'fish',
      'rabbit',
      'turtle',
      'squirrel',
      'snail',
      'rat',
      'panda',
      'bug',
      'worm',
      'shell',
      'bone',
      'doghouse',
      'birdhouse',
    ],
  },
  {
    id: 'science',
    icons: [
      'flask-conical',
      'flask-round',
      'test-tube',
      'test-tubes',
      'beaker',
      'atom',
      'dna',
      'microscope',
      'telescope',
      'magnet',
      'orbit',
      'rocket',
      'satellite',
      'sigma',
    ],
  },
  {
    id: 'alphabet',
    icons: [
      'letters',
      'letter-a',
      'letter-b',
      'letter-c',
      'letter-d',
      'letter-e',
      'letter-f',
      'letter-g',
      'letter-h',
      'letter-i',
      'letter-j',
      'letter-k',
      'letter-l',
      'letter-m',
      'letter-n',
      'letter-o',
      'letter-p',
      'letter-q',
      'letter-r',
      'letter-s',
      'letter-t',
      'letter-u',
      'letter-v',
      'letter-w',
      'letter-x',
      'letter-y',
      'letter-z',
    ],
  },
] as const satisfies readonly { id: string; icons: readonly LucideIconName[] }[]

export type CollectionIconGroup = (typeof COLLECTION_ICON_GROUPS)[number]
export type CollectionIconGroupId = CollectionIconGroup['id']

/** An icon a collection can have: one of the groups' icons. What a collection stores. */
export type CollectionIconName = CollectionIconGroup['icons'][number]

/** Every icon users can pick, group after group. */
export const COLLECTION_ICON_CHOICES: readonly CollectionIconName[] =
  COLLECTION_ICON_GROUPS.flatMap(group => group.icons)

/** The form's single row under the search: the first group. */
export const MAIN_COLLECTION_ICONS: readonly CollectionIconName[] =
  COLLECTION_ICON_GROUPS[0].icons

/** What a collection gets when its icon isn't available (unknown, removed or missing). */
export const DEFAULT_COLLECTION_ICON = 'folder' satisfies CollectionIconName

/**
 * Icons collections stored before Lucide (Material Symbols names), and the Lucide icon each
 * became. Saved collections and older `.fav` exports still use them: `toCollectionIcon` reads
 * them through this table, and gives the folder when the Lucide icon isn't offered anymore.
 * Never remove an entry.
 */
const LEGACY_ICONS: Readonly<Record<string, LucideIconName>> = {
  folder: 'folder',
  favorite: 'heart',
  restaurant: 'utensils',
  flight: 'plane',
  menu_book: 'book-open',
  palette: 'palette',
  code: 'code',
  music_note: 'eighth-notes',
  movie: 'clapperboard',
  shopping_bag: 'shopping-bag',
  fitness_center: 'dumbbell',
  school: 'graduation-cap',
  work: 'briefcase',
  home: 'house',
  pets: 'paw-print',
  sports_esports: 'gamepad-2',
  photo_camera: 'camera',
  lightbulb: 'lightbulb',
  star: 'star',
  bookmark: 'bookmark',
  local_cafe: 'coffee',
  local_bar: 'wine',
  cake: 'cake-slice',
  local_pizza: 'pizza',
  beach_access: 'tree-palm',
  hiking: 'mountain',
  directions_car: 'car',
  park: 'trees',
  eco: 'leaf',
  shopping_cart: 'shopping-cart',
  checkroom: 'shirt',
  savings: 'piggy-bank',
  spa: 'flower-2',
  self_improvement: 'sparkles',
  psychology: 'brain',
  child_care: 'baby',
  headphones: 'headphones',
  podcasts: 'mic-signal',
  sports_soccer: 'trophy',
  brush: 'brush',
  science: 'flask-conical',
  language: 'languages',
  newspaper: 'newspaper',
  build: 'wrench',
}

/** Font character of every name, aliases included (e.g. `music`, renamed `eighth-notes`). */
const codepointOf: Readonly<Record<string, number>> = codepoints
const tagsOf: Readonly<Record<string, readonly string[]>> = iconTags

/** The current name of each character, to resolve an alias to it. */
const nameOfCodepoint = new Map<number, string>(
  Object.keys(iconTags).map(name => [codepointOf[name] ?? -1, name])
)

const has = (object: object, key: string) =>
  Object.prototype.hasOwnProperty.call(object, key)

const available: ReadonlySet<string> = new Set(COLLECTION_ICON_CHOICES)

/** True for the icons collections can have now: the groups' icons. */
export function isCollectionIcon(value: unknown): value is CollectionIconName {
  return typeof value === 'string' && available.has(value)
}

/** `PawPrint` → `paw-print`: icon names as Lucide's React components spell them. */
function fromComponentName(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-zA-Z])(\d)/g, '$1-$2')
    .toLowerCase()
}

/** A stored name as the current Lucide name it stands for, if any (before checking it's offered). */
function toLucideName(value: string): string | undefined {
  if (has(LEGACY_ICONS, value)) {
    return LEGACY_ICONS[value]
  }
  const name = /^[A-Z]/.test(value) ? fromComponentName(value) : value
  if (has(iconTags, name)) {
    return name
  }
  // An alias of a renamed icon shares its font character.
  const codepoint = has(codepointOf, name) ? codepointOf[name] : undefined
  return codepoint === undefined ? undefined : nameOfCodepoint.get(codepoint)
}

/**
 * A stored or imported icon as one collections can have now, or null if it isn't available (the
 * caller falls back to `DEFAULT_COLLECTION_ICON`). Accepts current names, and older ones: Lucide
 * aliases of renamed icons, component-style names (`PawPrint`) and pre-Lucide Material names.
 * An icon that's no longer offered, under any name, gives null: removing icons from the groups
 * never leaves a collection with an icon the app doesn't offer.
 */
export function toCollectionIcon(value: unknown): CollectionIconName | null {
  if (typeof value !== 'string') {
    return null
  }
  if (isCollectionIcon(value)) {
    return value
  }
  const name = toLucideName(value)
  return isCollectionIcon(name) ? name : null
}

/**
 * The font character that draws an icon. Anything that isn't available draws a folder, so a value
 * that slipped past `toCollectionIcon` still shows an icon.
 */
export function getIconGlyph(name: string): string {
  const icon = isCollectionIcon(name) ? name : DEFAULT_COLLECTION_ICON
  const codepoint = codepointOf[icon]
  return codepoint === undefined ? '' : String.fromCodePoint(codepoint)
}

/** Lucide's search keywords for an icon (e.g. `heart`: love, like, emotion…). */
export function getIconTags(name: CollectionIconName): readonly string[] {
  return tagsOf[name] ?? []
}
