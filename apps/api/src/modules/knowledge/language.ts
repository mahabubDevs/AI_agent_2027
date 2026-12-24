import { words } from './text';

export type Language = 'bangla' | 'banglish' | 'english';

/** Common Bangla words as people type them in English letters. English words are left out on purpose. */
const BANGLISH = new Set(('ache achen ase asen achi asi nai nei koto kto kotho koy koyta koyti dam daam taka ki kii keno kano kemne kemon kivabe kibhabe kmne '
  + 'kobe kokhon kothay kothai kon konta kar jabe jbe hobe hbe hoy hoi hoise hoyeche lagbe lage pabo pai paben pawa dibo diben dibe nibo niben nite '
  + 'kinbo kinte kinben korbo korbe korben korte kore korle korsi korchi korlam korun koren parbo parben pari parbe ami amar amr amra amader apni apnar apnader '
  + 'tumi tomar eta ata eita oita ota eti er theke thaka jonno jonne sathe shathe shate bolen bolun bolo janan jante jante chai cai chacchi vai vaiya bhai apu '
  + 'akta ekta ekti akti ektu aktu onek kichu kisu shob naki na hae haan ji ji accha acha thik dhonnobad kothar kotha dorkar bujhlam bujhi bujhte valo bhalo '
  + 'ekhon akhon aj kal din tahole kintu abar ar aro jodi kinechi kinsi peyechi paisi pacchi hocche hosse').split(' '));

/** Null when there is nothing to go by, such as an emoji or a number. */
export function languageOf(text: string): Language | null {
  if (/\p{Script=Bengali}/u.test(text)) return 'bangla';
  const latin = words(text).filter((w) => /[a-z]/.test(w));
  if (!latin.length) return null;
  return latin.some((w) => BANGLISH.has(w)) ? 'banglish' : 'english';
}
