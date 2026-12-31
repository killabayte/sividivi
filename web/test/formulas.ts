import type { Language } from "../src/language.ts";

type Formula = { zh: string } & Record<Language, string>;
const formula = (zh: string, cis: string, uk: string, en: string): Formula => ({ zh, cis, uk, en });

/**
 * The words that come back again and again in the Chinese book, and the one way each language says them. `~` stands for
 * the ending of a word. A longer formula goes before the shorter one inside it.
 */
export const formulas = [
  formula("吉", "(?<!(?<!\\p{L})(?:нет|не) )счасть~(?! нет)", "(?<!(?<!\\p{L})(?:немає|не) )щаст~(?! немає)", "(?<!(?<!\\p{L})(?:no|not) )good fortune"),
  formula("元吉", "велико~ счасть~", "найвищ~ щаст~", "supreme good fortune"),
  formula("大吉", "большо~ счасть~", "велик~ щаст~", "great good fortune"),
  formula("凶", "бед(?:а|ы|е|у|ой)", "бід(?:а|и|і|у|ою)", "misfortune"),
  formula("无咎", "вины (?:нет|не будет)|ни вины|не в вину", "провини (?:немає|не буде)|ні провини|не на провину", "no blame"),
  formula("无大咎", "большой вины нет", "великої провини немає", "no great blame"),
  formula("嗟若，无咎", "вздыхает[.] винить некого", "зітхає[.] винити нема кого", "sighs[.] there is no one to blame"),
  formula("吝", "стыд~", "сором~", "shame"),
  formula("厲", "опасн~", "небезпе~", "danger~"),
  formula("坎有險", "в бездне есть опасность", "у безодні є небезпека", "in the abyss there is danger"),
  formula("險且枕", "опасно, и опора шаткая", "небезпечно, і опора хитка", "dangerous, and the support is shaky"),
  formula("亨", "успех~", "успіх~", "success"),
  formula("亨于", "подносит дары|приносит жертву", "підносить дари|приносить жертву", "presents offerings to|makes an offering on"),
  formula("享于帝", "приносит жертву владыке", "приносить жертву владиці", "makes an offering to the lord on high"),
  formula("元亨", "велик~ успех~", "найвищ~ успіх~", "supreme success"),
  formula("貞", "стойк~", "стійк~", "steadfast~"),
  formula("貞凶", "(?:даже|и) при стойкости беда", "навіть за стійкості біда", "even with steadfastness, misfortune"),
  formula("貞厲",
    "храни стойкость[.] опасно|даже при стойкости опасно|храни стойкость и помни об опасности",
    "зберігай стійкість[.] небезпечно|навіть за стійкості небезпечно|зберігай стійкість і пам’ятай про небезпеку",
    "stay steadfast[.] dangerous|even with steadfastness, danger|stay steadfast and keep the danger in mind"),
  formula("貞吝", "даже при стойкости стыд", "навіть за стійкості сором", "even with steadfastness, shame"),
  formula("利貞", "стойкость на пользу", "стійкість на користь", "steadfastness helps"),
  formula("利居貞", "стойкость на своём месте на пользу", "стійкість на своєму місці на користь", "steadfastness in one’s place helps"),
  formula("利永貞", "долгая стойкость на пользу", "довга стійкість на користь", "lasting steadfastness helps"),
  formula("利君子貞", "стойкость благородного человека на пользу", "стійкість шляхетної людини на користь", "the noble person’s steadfastness helps"),
  formula("不利君子貞", "стойкость благородного человека не на пользу", "стійкість шляхетної людини не на користь", "the noble person’s steadfastness does not help"),
  formula("貞疾", "затяжная болезнь", "затяжна хвороба", "a lingering illness"),
  formula("得童僕貞", "обретает верность юного слуги", "здобуває вірність юного слуги", "gains the loyalty of a young servant"),
  formula("喪其童僕，貞厲", "утрачена верность юного слуги[.] опасно", "втрачено вірність юного слуги[.] небезпечно", "the young servant’s loyalty is lost[.] danger"),
  formula("勿用永貞", "долгая стойкость не нужна", "довга стійкість не потрібна", "lasting steadfastness is not needed"),
  formula("苦節，貞凶", "горькая мера[.] стойкость приносит беду", "гірка міра[.] стійкість приносить біду", "bitter limits[.] steadfastness brings misfortune"),
  formula("登于天，貞凶", "поднимается до небес[.] стойкость приносит беду", "підіймається до небес[.] стійкість приносить біду", "rises to heaven[.] steadfastness brings misfortune"),
  formula("孚", "(?:по)?вер(?:а|ы|е|у|ой|ь|ит|ят|ить|но)", "(?:по)?вір(?:а|и|і|у|ою|ь|ять|ить|ити|но)", "trust(?:s|ed|ing)?"),
  formula("孚兌", "искренняя радость", "щира радість", "sincere joy"),
  formula("孚號", "взывай искренне", "закликай зі щирою вірою", "call out in sincere trust"),
  formula("有孚于小人", "мелкие люди поверят", "їй стануть вірити дрібні люди", "this wins the trust of petty people"),
  formula("孚蹢躅", "непременно будет рваться", "неодмінно рватиметься", "is bound to struggle"),
  formula("允升", "ему верят, и он поднимается", "йому вірять, і він піднімається", "is trusted and ascends"),
  formula("聞言不信", "слышит слова и не верит", "чує слова й не вірить", "hears the words and does not believe them"),
  formula("有言不信", "говорит, а словам не верят", "говорить, а словам не вірять", "speaks, but the words are not believed"),
  formula("悔", "сожалени~", "жал(?:ь|ю|ем)|жалкува~", "regret~"),
  formula("動悔", "двинусь, пожалею", "рушу, і прийде жаль", "if i move, i will regret it"),
  formula("君子", "благородн~ (?:человек~|люд~)", "шляхетн~ люд~", "noble (?:person|people)"),
  formula("小人", "мелк~ (?:человек~|люд~)", "дрібн~ люд~", "petty (?:person|people)"),
  formula("大人", "велик~ человек~", "велик~ людин~", "great person"),
  formula("利涉大川", "хорошо переправиться через большую реку", "добре переправитися через велику річку", "it is good to cross the great river"),
  formula("不利涉大川", "не стоит переправляться через большую реку", "не варто переправлятися через велику річку", "it is not good to cross the great river"),
  formula("利見大人", "хорошо увидеться с великим человеком", "добре побачитися з великою людиною", "it helps to see the great person"),
  formula("有攸往", "отправ~ в путь|есть куда идти", "вируш~ [ву] дорогу|є куди йти", "set out|has somewhere to go"),
  formula("利有攸往", "хорошо отправиться в путь", "добре вирушити в дорогу", "it is good to set out"),
  formula("不利有攸往", "не стоит отправляться в путь", "не варто вирушати в дорогу", "it is not good to set out"),
  formula("勿用有攸往", "отправляться в путь не надо", "вирушати в дорогу не треба", "do not set out"),
  formula("勿用", "действовать не надо", "діяти не треба", "do not act"),
  formula("勿用師", "войско в ход пускать не надо", "військо в хід пускати не треба", "do not use the army"),
  formula("小人勿用", "мелких людей к делу брать не надо", "дрібних людей до діла брати не треба", "do not employ petty people"),
  formula("勿用取女", "брать её в жёны не надо", "брати її за дружину не треба", "do not take this woman as a wife"),
  formula("无攸利", "ничего хорошего не выйдет", "нічого доброго не вийде", "nothing good will come of it"),
  formula("无不利", "вс[её] выйдет хорошо", "усе вийде на добре", "everything will turn out well"),
].sort((a, b) => b.zh.length - a.zh.length);

/** The formulas in the order in which a text has them, by their Chinese signs. */
const find = (text: string, language: "zh" | Language) => {
  const ways = formulas.map((formula) => `(${formula[language].replaceAll("~", "\\p{L}*")})`).join("|");
  const whole = language === "zh" ? ways : `(?<!\\p{L})(?:${ways})(?!\\p{L})`;
  return [...text.toLowerCase().matchAll(new RegExp(whole, "gu"))].map((found) => formulas[found.slice(1).findIndex(Boolean)]!.zh);
};
export const inChinese = (text: string) => find(text, "zh");
export const translated = (text: string, language: Language) => find(text, language);
