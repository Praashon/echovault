import { ContentMode, EchoMood } from '@/types/echo';

// SFW Poetic Templates
const SFW_TEMPLATES = [
  'Like a {object} dancing in moonlight, secrets unfold in whispered dreams...',
  'The {object} holds a universe of wonder, waiting to be discovered by curious souls.',
  'In the stillness where {object} meets shadow, magic awakens.',
  'A {object} is never just what it seems—look deeper, and mysteries bloom.',
  'The {object} speaks in riddles only the heart can understand.',
  'Where the {object} rests, ancient stories stir to life.',
  'Touch the {object} and feel the pulse of forgotten tales.',
  'The {object} guards secrets older than memory itself.',
  'In every {object}, a doorway to wonder hides in plain sight.',
  'The {object} knows what you seek, even before you ask.',
  'Like wind through leaves, the {object} carries whispers of fate.',
  'The {object} reflects not your face, but your deepest dreams.',
  'Where light meets {object}, truth begins its gentle dance.',
  'The {object} is a key—but which door will you unlock?',
  'In the presence of {object}, time bends and possibilities multiply.',
  'The {object} remembers what the world has forgotten.',
  'A single {object} can hold the weight of a thousand stories.',
  'The {object} waits patiently for those who dare to wonder.',
  'Look at the {object}—it sees you more clearly than you see yourself.',
  'The {object} is a mirror to dimensions unseen.',
];

// NSFW Erotic Templates (62 templates as specified)
const NSFW_TEMPLATES = [
  'The {object} pressed against your lips... imagine my tongue tracing lower...',
  'This {object} feels so firm in your grip... just like I would...',
  'The {object} warming between your palms... my skin would feel hotter...',
  'Like the {object} surrendering to your touch... I would yield the same...',
  'The {object} glistens... as would my lips after tasting yours...',
  'Hold the {object} closer... feel my breath where it rests...',
  'The {object} curves so perfectly... like the small of my back...',
  'Let the {object} guide your hands... where I want them to wander...',
  'The {object} has secrets... whispered only in darkness, skin against skin...',
  'Feel the {object} pulse... like my heart racing beneath your fingertips...',
  'The texture of the {object}... imagine it trailing down your spine...',
  'This {object} knows the rhythm... of bodies moving as one...',
  'The {object} opens slowly... like my lips parting for yours...',
  'Press the {object} to your chest... feel what I feel when we\'re close...',
  'The warmth of the {object}... pales against the heat between us...',
  'Like the {object} waiting to be claimed... so am I...',
  'The {object} trembles... as I would beneath your gaze...',
  'Trace the edge of the {object}... as you would trace my collarbone...',
  'The {object} holds my scent... carry me with you...',
  'In the shadow of the {object}... our silhouettes would intertwine...',
  'The {object} catches light... like sweat on heated skin...',
  'Wrap yourself around the {object}... as you would around me...',
  'The {object} fits perfectly... in places words cannot describe...',
  'Feel the {object} respond... to the pressure of your desire...',
  'The {object} drips slowly... anticipation made liquid...',
  'Like the {object} stripped bare... I await your discovery...',
  'The weight of the {object}... mirrors the ache of wanting...',
  'This {object} tastes of midnight... and forbidden pleasures...',
  'The {object} whispers secrets... that make cheeks flush crimson...',
  'Hold the {object} tighter... don\'t let go until morning...',
  'The {object} leaves marks... as would my nails on your back...',
  'Like silk sliding over {object}... imagine it sliding over you...',
  'The {object} opens doors... to rooms we\'ve only imagined...',
  'Feel the {object} surrender... resistance melting away...',
  'The {object} knows your name... moans it in the dark...',
  'This {object} burns with patience... flames waiting to consume...',
  'The edge of the {object}... sharp as bitten lips...',
  'Like the {object} in candlelight... shadows dance across bare skin...',
  'The {object} remembers... every place our bodies met...',
  'Press deeper into the {object}... cross the threshold of desire...',
  'The {object} promises nothing... and everything at once...',
  'This {object} carries the weight... of unspoken hungers...',
  'The {object} blooms open... like roses in heated breath...',
  'Feel the {object} tighten... anticipation coiled like a spring...',
  'The {object} leaves traces... evidence of passion spent...',
  'Like the {object} wet with dew... my skin glistens for you...',
  'This {object} hides what you seek... in its deepest folds...',
  'The {object} arches back... offering itself completely...',
  'Feel the {object} quicken... urgency building without words...',
  'The {object} breaks open... revealing sweetness within...',
  'Like {object} tangled in sheets... we would lose ourselves...',
  'This {object} demands attention... commands your full focus...',
  'The {object} shivers slightly... electric anticipation...',
  'Hold the {object} to your ear... hear the echo of my whispers...',
  'The {object} stretches luxuriously... lazy satisfaction personified...',
  'Like the {object} catching flame... our touch ignites...',
  'This {object} knows no shame... only pure, raw wanting...',
  'The {object} bends gracefully... supple under skilled hands...',
  'Feel the {object} release... tension transforming to bliss...',
  'The {object} lies still now... spent and satisfied...',
  'Like the {object} in afterglow... we rest, intertwined...',
  'This {object} holds our secret... sealed with a breathless kiss...',
];

const MOOD_MODIFIERS: Record<EchoMood, { prefix: string; suffix: string }> = {
  mystical: {
    prefix: 'In the realm of shadow and starlight...',
    suffix: '...the veil between worlds grows thin.',
  },
  sensual: {
    prefix: 'Heat rises like morning mist...',
    suffix: '...desire writes its own language.',
  },
  playful: {
    prefix: 'Mischief sparkles in hidden corners...',
    suffix: '...laughter echoes in secret places.',
  },
  enigmatic: {
    prefix: 'Questions multiply in darkness...',
    suffix: '...answers dissolve like morning dreams.',
  },
};

export function generateRiddle(
  objects: string[],
  mode: ContentMode,
  mood: EchoMood
): string {
  const templates = mode === 'nsfw' ? NSFW_TEMPLATES : SFW_TEMPLATES;
  const randomTemplate = templates[Math.floor(Math.random() * templates.length)];
  const randomObject = objects[Math.floor(Math.random() * objects.length)] || 'mystery';

  // Replace {object} placeholder
  let riddle = randomTemplate.replace(/\{object\}/g, randomObject);

  // Add mood modifiers for SFW mode
  if (mode === 'sfw') {
    const modifier = MOOD_MODIFIERS[mood];
    if (Math.random() > 0.5) {
      riddle = `${modifier.prefix}\n\n${riddle}\n\n${modifier.suffix}`;
    }
  }

  return riddle;
}

// Void Echo fallback riddles - used when AI cannot identify the object
const VOID_ECHO_TEMPLATES = [
  'In the void between seeing and knowing, a mystery dwells unnamed...\n\nThe shadows hold what eyes cannot grasp—\na secret too profound for simple words.',
  'What lies beyond recognition calls to you...\n\nThe unseen has its own poetry,\nwhispering truths that transcend form.',
  'Some mysteries refuse to be named...\n\nIn this darkness, possibility blooms—\nevery undefined thing contains multitudes.',
  'The void speaks in frequencies below understanding...\n\nWhat cannot be seen is not absent,\nbut waiting to be felt.',
  'At the edge of perception, wonder lives...\n\nThe unnamed holds more power than the known,\nfor it carries infinite potential.',
  'Here dwells something beyond categories...\n\nLike dreams that slip away at dawn,\nits essence defies capture.',
  'The formless speaks louder than form...\n\nIn this mystery, find yourself—\nfor we too are more than what can be named.',
  'Between the knowable and the infinite, you stand...\n\nThis echo carries no object,\nonly the pure vibration of existence.',
];

const VOID_ECHO_NSFW_TEMPLATES = [
  'In the darkness where form dissolves, desire finds new shapes...\n\nThe unseen touches deeper than skin,\nreaching places eyes could never find.',
  'What cannot be named stirs something primal...\n\nMystery itself becomes the seduction—\nthe unknown is its own aphrodisiac.',
  'Beyond recognition, the body remembers...\n\nSome pleasures exist outside language,\nfelt only in the spaces between heartbeats.',
  'The void holds secrets the light cannot...\n\nIn this darkness, surrender completely—\nlet the unnamed possess you.',
  'Where seeing ends, feeling deepens...\n\nThe mystery becomes your lover now,\ntracing paths no words can follow.',
];

export function generateVoidEchoRiddle(mode: ContentMode): string {
  const templates = mode === 'nsfw' ? VOID_ECHO_NSFW_TEMPLATES : VOID_ECHO_TEMPLATES;
  return templates[Math.floor(Math.random() * templates.length)];
}

export function isVoidEchoNeeded(objects: string[]): boolean {
  const voidIndicators = ['mystery', 'unknown', 'unclear', 'unidentified', 'void', 'shadow', 'darkness'];
  return objects.every(obj => voidIndicators.includes(obj.toLowerCase()));
}

export function generateRuneSequence(length: number = 30): string[] {
  const RUNE_CHARS = [
    'ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᚲ', 'ᚷ', 'ᚹ', 'ᚺ', 'ᚾ',
    'ᛁ', 'ᛃ', 'ᛇ', 'ᛈ', 'ᛉ', 'ᛊ', 'ᛏ', 'ᛒ', 'ᛖ', 'ᛗ',
    'ᛚ', 'ᛜ', 'ᛞ', 'ᛟ', 'ᚪ', 'ᚫ', 'ᚣ', 'ᛠ', 'ᛡ', 'ᛢ'
  ];

  return Array.from({ length }, () =>
    RUNE_CHARS[Math.floor(Math.random() * RUNE_CHARS.length)]
  );
}

export function encryptToRunes(text: string): string {
  const RUNE_MAP: Record<string, string> = {
    'a': 'ᚨ', 'b': 'ᛒ', 'c': 'ᚲ', 'd': 'ᛞ', 'e': 'ᛖ',
    'f': 'ᚠ', 'g': 'ᚷ', 'h': 'ᚺ', 'i': 'ᛁ', 'j': 'ᛃ',
    'k': 'ᚲ', 'l': 'ᛚ', 'm': 'ᛗ', 'n': 'ᚾ', 'o': 'ᛟ',
    'p': 'ᛈ', 'q': 'ᚲ', 'r': 'ᚱ', 's': 'ᛊ', 't': 'ᛏ',
    'u': 'ᚢ', 'v': 'ᚹ', 'w': 'ᚹ', 'x': 'ᛉ', 'y': 'ᚣ',
    'z': 'ᛉ', ' ': ' ', '\n': '\n', '.': '᛫', ',': '᛫',
    '!': '᛭', '?': '᛭', "'": '', '"': '', '-': '᛫',
  };

  return text
    .toLowerCase()
    .split('')
    .map(char => RUNE_MAP[char] || char)
    .join('');
}
