import {
  siSpotify,
  siApplemusic,
  siAppletv,
  siIcloud,
  siApple,
  siYoutubemusic,
  siYoutube,
  siGoogleplay,
  siGooglegemini,
  siGoogle,
  siNetflix,
  siHbomax,
  siParamountplus,
  siCrunchyroll,
  siPlex,
  siDeezer,
  siSoundcloud,
  siTidal,
  siAudible,
  siTwitch,
  siDiscord,
  siPlaystation,
  siSteam,
  siEpicgames,
  siEa,
  siUbisoft,
  siRoblox,
  siRiotgames,
  siClaude,
  siPerplexity,
  siGithub,
  siNotion,
  siFigma,
  siDropbox,
  siProton,
  siNordvpn,
  siDuolingo,
  siStrava,
  siOrange,
  siSncf,
  siUbereats,
  siUber,
  siDeliveroo,
  siAirbnb,
  siBookingdotcom,
  siPaypal,
  siRevolut,
  siN26,
  siLydia,
  siKlarna,
  siVinted,
  siIkea,
  siCarrefour,
  siFnac,
  siSnapchat,
  siInstagram,
  siTiktok,
  siTinder,
  siPatreon,
  type SimpleIcon,
} from 'simple-icons'

/** Une icône enregistrée est soit un emoji, soit un logo noté « brand:<nom> », soit une image importée. */
export type Brand = { id: string; label: string; match: RegExp; path: string; bg: string; fg: string }

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}

const brand = (icon: SimpleIcon, label: string, match: RegExp, bg = `#${icon.hex}`, fg = luminance(bg) > 0.4 ? '#000000' : '#ffffff'): Brand => ({
  id: `brand:${icon.slug}`, label, match, path: icon.path, bg, fg,
})

/** L'ordre compte : « Apple Music » doit être testé avant « Apple ». */
export const brands: Brand[] = [
  brand(siSpotify, 'Spotify', /spotify/i),
  brand(siApplemusic, 'Apple Music', /apple ?music/i),
  brand(siAppletv, 'Apple TV', /apple ?tv/i),
  brand(siIcloud, 'iCloud', /icloud/i),
  brand(siApple, 'Apple', /\bapple\b|app ?store/i),
  brand(siYoutubemusic, 'YouTube Music', /(youtube|yt) ?music/i),
  brand(siYoutube, 'YouTube', /youtube/i, '#ffffff', '#ff0000'),
  brand(siGoogleplay, 'Google Play', /google ?play|play ?store/i, '#ffffff', '#34a853'),
  brand(siGooglegemini, 'Gemini', /gemini/i),
  brand(siGoogle, 'Google', /google/i, '#ffffff', '#4285f4'),
  brand(siNetflix, 'Netflix', /netflix/i, '#000000', '#e50914'),
  brand(siHbomax, 'HBO Max', /\bhbo\b/i),
  brand(siParamountplus, 'Paramount+', /paramount/i),
  brand(siCrunchyroll, 'Crunchyroll', /crunchyroll/i),
  brand(siPlex, 'Plex', /\bplex\b/i),
  brand(siDeezer, 'Deezer', /deezer/i),
  brand(siSoundcloud, 'SoundCloud', /soundcloud/i),
  brand(siTidal, 'Tidal', /\btidal\b/i),
  brand(siAudible, 'Audible', /audible/i),
  brand(siTwitch, 'Twitch', /twitch/i),
  brand(siDiscord, 'Discord', /discord|\bnitro\b/i),
  brand(siPlaystation, 'PlayStation', /playstation|\bps ?(plus|[45])\b/i),
  brand(siSteam, 'Steam', /\bsteam\b/i),
  brand(siEpicgames, 'Epic Games', /epic ?games|fortnite/i),
  brand(siEa, 'EA', /\bea (play|sports|games)\b/i),
  brand(siUbisoft, 'Ubisoft', /ubisoft/i),
  brand(siRoblox, 'Roblox', /roblox/i),
  brand(siRiotgames, 'Riot Games', /riot ?games|valorant|league of legends/i),
  brand(siClaude, 'Claude', /^claude$|claude (pro|max|ai|code)\b|anthropic/i, '#d97757', '#ffffff'),
  brand(siPerplexity, 'Perplexity', /perplexity/i),
  brand(siGithub, 'GitHub', /github/i),
  brand(siNotion, 'Notion', /\bnotion\b/i),
  brand(siFigma, 'Figma', /figma/i),
  brand(siDropbox, 'Dropbox', /dropbox/i),
  brand(siProton, 'Proton', /\bproton\b|protonmail/i),
  brand(siNordvpn, 'NordVPN', /nord ?vpn/i),
  brand(siDuolingo, 'Duolingo', /duolingo/i),
  brand(siStrava, 'Strava', /strava/i),
  brand(siOrange, 'Orange', /\borange\b(?! bleu)/i, '#ff7900', '#ffffff'),
  brand(siSncf, 'SNCF', /sncf/i),
  brand(siUbereats, 'Uber Eats', /uber ?eats/i),
  brand(siUber, 'Uber', /\buber\b/i),
  brand(siDeliveroo, 'Deliveroo', /deliveroo/i),
  brand(siAirbnb, 'Airbnb', /airbnb/i),
  brand(siBookingdotcom, 'Booking', /\bbooking\b/i),
  brand(siPaypal, 'PayPal', /paypal/i),
  brand(siRevolut, 'Revolut', /revolut/i),
  brand(siN26, 'N26', /\bn26\b/i),
  brand(siLydia, 'Lydia', /^lydia$/i),
  brand(siKlarna, 'Klarna', /klarna/i),
  brand(siVinted, 'Vinted', /vinted/i),
  brand(siIkea, 'IKEA', /\bikea\b/i),
  brand(siCarrefour, 'Carrefour', /carrefour/i),
  brand(siFnac, 'Fnac', /\bfnac\b/i),
  brand(siSnapchat, 'Snapchat', /snap(chat|\+)/i),
  brand(siInstagram, 'Instagram', /instagram/i),
  brand(siTiktok, 'TikTok', /tik ?tok/i),
  brand(siTinder, 'Tinder', /tinder/i),
  brand(siPatreon, 'Patreon', /patreon/i),
]
const byId = new Map(brands.map((b) => [b.id, b]))
export const findBrand = (icon: string) => byId.get(icon)
/** Une image importée par la personne, réduite et stockée avec ses données. */
export const isImage = (icon: string) => /^data:image\/(png|jpeg|webp);base64,/.test(icon)
/** Le dernier emoji d'un texte, ou null. Gère les emojis composés (drapeaux, teintes, familles). */
export function lastEmoji(text: string): string | null {
  const parts = [...new Intl.Segmenter('fr', { granularity: 'grapheme' }).segment(text)].map((s) => s.segment)
  return parts.filter((p) => /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(p)).at(-1) ?? null
}
export const isBrandId = (icon: string) => icon.startsWith('brand:')

const guesses: [RegExp, string][] = [
  [/salaire|paie|paye|prime/i, '💼'],
  [/papi|papy|mamie|mamy|cadeau|anniv|no[eë]l|ch[eè]que/i, '🎁'],
  // Avant le téléphone : « hôtel » contient « tel ».
  [/h[oô]tel/i, '🏨'],
  [/\bski\b|\bskis\b|snow/i, '⛷️'],
  [/camping/i, '🏕️'],
  [/mariage/i, '💍'],
  [/b[eé]b[eé]/i, '👶'],
  [/permis|[eé]tudes/i, '🎓'],
  [/travaux/i, '🔧'],
  [/impr[eé]vu/i, '🆘'],
  [/\bmoto\b/i, '🏍️'],
  [/v[eé]lo\b/i, '🚲'],
  [/concert|festival/i, '🎤'],
  [/ordi\b|ordinateur|macbook/i, '💻'],
  [/spotify|deezer|music|musique/i, '🎧'],
  [/apple|icloud|google|cloud/i, '☁️'],
  [/netflix|disney|prime vid|canal|cin[eé]|stream/i, '🎬'],
  [/orange bleu|sport|gym|fit|muscu|basic/i, '🏋️'],
  [/loyer|maison|appart|cr[eé]dit immo/i, '🏠'],
  [/t[eé]l|mobile|forfait|free|sfr|orange|bouygues|sosh/i, '📱'],
  [/internet|box|wifi/i, '🛜'],
  [/[eé]lec|edf|engie|gaz|eau/i, '💡'],
  [/voiture|auto|essence|carburant|parking/i, '🚗'],
  [/train|sncf|navigo|bus|m[eé]tro|transport/i, '🚆'],
  [/avion|voyage|vacance/i, '✈️'],
  [/assur|mutuelle/i, '🛡️'],
  [/jeu|game|playstation|xbox|nintendo|steam/i, '🎮'],
  [/course|resto|repas/i, '🍽️'],
]
const guessEmoji = (name: string, income: boolean) => guesses.find(([r]) => r.test(name))?.[1] ?? (income ? '💰' : '🧾')
const guessBrand = (name: string) => brands.find((b) => b.match.test(name.trim()))?.id

export const guessIcon = (name: string, income: boolean) => guessBrand(name) ?? guessEmoji(name, income)

/** Remplace par un logo l'emoji que l'app avait choisi seule ; un emoji choisi à la main est gardé. */
export const upgradeIcon = <T extends { name: string; icon: string; amount: number }>(x: T): T =>
  x.icon === guessEmoji(x.name, x.amount > 0) ? { ...x, icon: guessIcon(x.name, x.amount > 0) } : x
