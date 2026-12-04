// Разбор текста: слова, эмодзи, смех, «нежности». Без словарей и морфологии, чтобы всё весило килобайты.

const STOP = `
а без более бы был была были было быть в вам вас весь во вот все всего всех вы где да даже для до его ее ей ему если есть еще же за здесь и из или им их к как ко когда кто ли либо мне может мы на надо наш не него нее нет ни них но ну о об однако он она они оно от очень по под при с со так также такой там те тем то того тоже той только том ты у уже хотя чего чей чем что чтобы чье чья эта эти это я
меня мой моя мое мои тебя тебе твой твоя твое твои себя себе свой своя свое свои его ее их нас нам вами ими нему ним ней
этот этого этой этому этим этом эту тот та ту тех теми тому
вообще просто типа щас сейчас тут туда сюда потом тогда пока ещё чуть вроде кстати короче значит конечно наверное ладно давай давайте окей ок оке хорошо норм
будет буду будешь будем будут было была были есть нету хочу хочешь могу можешь можно нужно надо знаю знаешь думаю кажется
какой какая какое какие который которая которое которые сколько почему зачем куда откуда
много мало там тут где-то что-то кто-то как-то какой-то нибудь либо
ага угу неа да-да ой ах эх ох мм ммм хм хмм ааа эээ
раз два три один одна одно одну одного одной день дня дней год года году время
the and you that for are with this was have not but what all can your just like get will about out there they one
from into then than them their these those our ours its who why when where how were been being has had does did done
would could should might must also only even still very really much more most some any other another because before after
gonna wanna gotta yeah yep nope okay cool don't doesn't didn't can't won't isn't aren't wasn't weren't couldn't wouldn't
i'm you're we're they're it's that's there's i've we've you'll i'll he'd she's let's what's here's
`;

export const STOPWORDS = new Set(
  STOP.split(/\s+/)
    .filter(Boolean)
    .map((w) => w.replace(/ё/g, 'е')),
);

const URL_RE = /https?:\/\/\S+|www\.\S+|t\.me\/\S+/gi;
const WORD_RE = /[\p{L}\p{N}]+(?:[-'][\p{L}]+)*/gu;
export const EMOJI_RE = /\p{Extended_Pictographic}(?:️|‍\p{Extended_Pictographic}|️?‍\p{Extended_Pictographic})*/gu;

export function tokenize(text: string): string[] {
  if (!text) return [];
  const clean = text.replace(URL_RE, ' ').toLowerCase().replace(/ё/g, 'е');
  return clean.match(WORD_RE) ?? [];
}

const LAUGH_WORDS = new Set(['ору', 'орнул', 'орнула', 'ржу', 'ржака', 'ржач', 'лол', 'кек', 'lol', 'lmao', 'ржунимагу', 'угар']);
const LAUGH_EMOJI = /[\u{1F602}\u{1F923}\u{1F639}\u{1F606}\u{1F605}]/u;

export function isLaughToken(tok: string): boolean {
  if (LAUGH_WORDS.has(tok)) return true;
  if (/^(ha){2,}h?$|^(ah){2,}a?$|^(he){2,}h?$/.test(tok)) return true;
  if (/^[ахпз]+$/.test(tok) && tok.length >= 4) {
    // «ахах», «хахаха», «ахпхахп»: хотя бы три стыка «ах/ха»
    const pairs = tok.match(/(?=(ах|ха))/g)?.length ?? 0;
    return pairs >= 3;
  }
  if (/^(хе){2,}х?$|^(хи){2,}х?$|^хех+$/.test(tok)) return true;
  return false;
}

export function isLaugh(text: string, tokens: string[]): boolean {
  if (LAUGH_EMOJI.test(text)) return true;
  for (const t of tokens) if (isLaughToken(t)) return true;
  return false;
}

/** Слово годится в «топ слов»: не служебное, не число, не смех, не короче трёх букв. */
export function isMeaningful(tok: string): boolean {
  if (tok.length < 3) return false;
  if (STOPWORDS.has(tok)) return false;
  if (/^\d+$/.test(tok)) return false;
  if (isLaughToken(tok)) return false;
  return true;
}

const LOVE_RE = /^(люблю|любимый|любимая|любимка|обожаю|целую|скучаю|love)$/;
const THANKS_RE = /^(спасибо|спасибки|спс|пасиб|пасибо|благодарю|thanks|thx|thankyou)$/;
const SORRY_RE = /^(прости|простите|извини|извините|сорри|сори|сорян|sorry|apologies)$/;

export function countTender(tokens: string[]): { love: number; thanks: number; sorry: number } {
  let love = 0,
    thanks = 0,
    sorry = 0;
  for (const t of tokens) {
    if (LOVE_RE.test(t)) love++;
    else if (THANKS_RE.test(t)) thanks++;
    else if (SORRY_RE.test(t)) sorry++;
  }
  return { love, thanks, sorry };
}

export function emojisOf(text: string): string[] {
  return text.match(EMOJI_RE) ?? [];
}
