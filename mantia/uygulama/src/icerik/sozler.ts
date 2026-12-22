// Haritada, sayılarda ve Bugün ekranında duran kısa sözler. Üslup sunucudaki yorumlarla aynıdır (worker.js USLUP):
// insanın yaptığı bir şeyi gösterir, sıfat dizmez; öğüt, övgü ve burç sözlüğü yok; hep tekrarlanan bir alışkanlık,
// kişinin cinsiyetini belli etmez. Kaynak İngilizce, t() ile çevrilir; çevirmene giden not araclar/metinler.mjs SOZ_NOTU.

import type { CinElement, Gok, Hayvan } from "../gok/cin";
import type { AyEvresi } from "../gok/gunluk";
import type { AciTuru } from "../gok/harita";
import type { KeltAgaci, MayaGunu } from "../gok/sayi";
import type { Cisim, Isaret } from "../gok/temel";

export type UcluYeri = "gunes" | "ay" | "yukselen";

/** Büyük üçlünün rolü: burç adının altında duran kısa etiket. */
export const UCLU_ROL: Record<UcluYeri, string> = { gunes: "What you run on", ay: "What settles you", yukselen: "What people meet first" };

/** Büyük üçlü: işaret aynı olsa da Güneş, Ay ve yükselende başka şey anlatır. */
export const UCLU: Record<UcluYeri, Record<Isaret, string>> = {
  gunes: {
    aries: "You say “I'll do it” before you've heard what it is. By the time the others agree on a plan you're back, out of breath, with half of it done.",
    taurus: "You've had the same breakfast for years and can defend it in detail. People call it stubborn until something falls apart and they all turn up at your table.",
    gemini: "You have eleven tabs open and four conversations running, and you're late because of a fifth. Ask you one thing and you answer three, one of them brilliantly.",
    cancer: "You remember what everyone ordered last time and who didn't finish it. You say you're not hungry, and then you're oddly proud when they ask for seconds.",
    leo: "You make an ordinary Tuesday feel like an occasion, and you do notice who joined in. You clap loudest at other people's birthdays and keep a quiet count at your own.",
    virgo: "You straighten pictures in other people's hallways. You spot the typo on the menu, say nothing, and have told someone by dessert.",
    libra: "You can argue for both restaurants so well that the kitchens close. Then you choose, everyone is relieved, and you start wondering about the other one.",
    scorpio: "You ask one question all evening, and it's the one people think about on the way home. What you noticed about them you keep to yourself, with the date.",
    sagittarius: "You book first and look at the map later. Your stories get a little longer each time, and even the people who were there want to hear them again.",
    capricorn: "You arrive with a plan, a second plan and a charger. You say the praise wasn't necessary, and you could repeat it word for word.",
    aquarius: "You join the group and then explain why you don't really do groups. Your oddest idea at dinner is usually the one everybody is using two years later.",
    pisces: "You know who has just argued before you've sat down. You miss your stop because of a song and still end up somewhere nice.",
  },
  ay: {
    aries: "When something upsets you, everybody knows within a minute, and within ten it's over. You're always a little puzzled that the others are still talking about it.",
    taurus: "On a bad day you cook something slow, put on the soft sweater and stop answering. By the second plate the world has improved and you're ready to hear what happened.",
    gemini: "You find out how you feel by telling somebody. The first friend gets the facts, the second gets the jokes, and by the third you know what it was about.",
    cancer: "You keep the ticket stubs, the messages and a voice note from three years ago. Nobody is allowed to laugh about that except you.",
    leo: "You say it's nothing, in a voice that can be heard in the kitchen. Someone asks twice, and that's all it takes: you're already making them laugh.",
    virgo: "When you're worried, the cupboards get sorted. Friends can tell how your week is going by how neatly the spices stand.",
    libra: "You can't rest while two people you like aren't speaking. You pass on the kind half of what each of them said and hope nobody compares notes.",
    scorpio: "“I'm fine” is the whole report, delivered with perfect calm. The one person who hears the rest has earned it over years, and still only gets chapter one.",
    sagittarius: "When it gets heavy you look up flights. You hardly ever take one; knowing that something leaves at seven is usually enough.",
    capricorn: "You deal with a hard day by finishing something. If there are tears at all, they come on a Sunday, during a commercial with a dog in it.",
    aquarius: "You explain your own heartbreak like an interesting article. Two days later you're at the supermarket and it catches up with you, next to the yogurt.",
    pisces: "You cry at the film, at the trailer and at a stranger's wedding. Afterwards you need an hour alone to sort out which of today's moods were yours.",
  },
  yukselen: {
    aries: "You've shaken hands, picked a seat and asked the first question while the others are still taking off their coats. People think you're in a hurry. That's your normal speed.",
    taurus: "People calm down next to you and can't say why. You sit down as if you'd always sat there, and nobody moves you before the coffee is finished.",
    gemini: "You know three things about the stranger at the bus stop before the bus comes. They feel they've known you for years, and you've told them almost nothing.",
    cancer: "New people get a careful look first and a snack second. Soon they're telling you about their mother and can't remember how it started.",
    leo: "The volume goes up a little when you come in, even when you come in quietly. Strangers ask you for directions in towns you've never been to.",
    virgo: "You look as if you know where the form goes, so people ask you. You do know. You've read the sign by the entrance, which nobody else does.",
    libra: "You find something to like about people in the first minute, and you say so. Only later do they notice you never said what you thought of the idea.",
    scorpio: "You say little at first and look a moment longer than usual. Half the room wonders what you're thinking; you're wondering where they got that lamp.",
    sagittarius: "You open with a joke, a little too loud, and it works. Ten minutes later you've been invited somewhere and said yes without asking where it is.",
    capricorn: "At ten you were already taken for the responsible one. People hand you the bill, the spare key and the microphone, and then they're surprised how funny you are.",
    aquarius: "People remember the coat, or the question you asked instead of hello. They can't quite place you, and you've no intention of helping.",
    pisces: "People tell you their life story on short train rides. You nod, forget the name, and remember for years what they were afraid of.",
  },
};

/** Merkür, Venüs ve Mars'ın bulunduğu burç: konuşması, sevmesi, kızması. */
export const GEZEGEN_BURC: Partial<Record<Cisim, Record<Isaret, string>>> = {
  mercury: {
    aries: "You answer before the question is finished, and you're right often enough to keep doing it.",
    taurus: "You sleep on it. The answer comes the next day, short, final and usually correct.",
    gemini: "You finish other people's sentences and improve them on the way. When the phone goes silent, you check the connection.",
    cancer: "You remember the tone long after the words are gone, and you can still do the voice.",
    leo: "You tell it with voices, gestures and a pause before the best part. The facts come along for the ride.",
    virgo: "You reread the message twice, move one comma and send it. The message is “ok”.",
    libra: "Your emails open with three friendly lines before anyone finds out what you want.",
    scorpio: "You hear what was left out. You bring it up later, in passing, when nobody is ready for it.",
    sagittarius: "You get straight to the point and then leave it for a better one. There's always a story from somewhere else.",
    capricorn: "You say it in one line and mean it. People ask if you're annoyed; you were being efficient.",
    aquarius: "You disagree first, to see what happens, and sometimes end up convinced.",
    pisces: "You start in the middle, because you've been thinking about it for an hour and assume everyone else has too.",
  },
  venus: {
    aries: "You write first. If it takes three days of strategy, you've lost interest by lunch on day one.",
    taurus: "You show love with food, clean sheets and being there at the time you said. Gifts have to feel good in the hand.",
    gemini: "You flirt with nicknames, strange links and one more question at midnight. Whoever answers in kind has won.",
    cancer: "You love by remembering: the allergy, the exam date, how they take their tea. You'd like someone to ask about yours.",
    leo: "You plan the surprise for weeks and can hardly keep it to yourself. One thank-you with details makes your month.",
    virgo: "You fix the bike, fill in the form and put a snack in the bag. That was the declaration, and you do hope it was noticed.",
    libra: "You choose the light, the music and the table by the window, and only then notice that you're nervous.",
    scorpio: "You don't do a little. Either you forget the name, or you know what they ordered on the first evening.",
    sagittarius: "You fall for accents, plans and people who come along without asking what to bring.",
    capricorn: "You book the table two weeks ahead and you're still there ten years later. That's your love letter.",
    aquarius: "First you're friends, then suspiciously good friends. The word for it comes up last, and you both laugh at it.",
    pisces: "You fall for the way someone looks at something else. The playlist is ready before the first date.",
  },
  mars: {
    aries: "You're angry for four minutes, out loud, and then you ask who wants pizza.",
    taurus: "It takes a lot to make you angry, which is why people still talk about the one time somebody managed.",
    gemini: "You win arguments on speed. The best line comes at once, and so does the wish that it hadn't.",
    cancer: "You don't shout. You do the dishes, and the whole building can hear how.",
    leo: "You'd rather do it big or not at all. Half a job embarrasses you more than losing.",
    virgo: "When you're angry, you get precise. The more exact your sentences become, the sooner they should apologize.",
    libra: "You stay polite so long that they think it's settled. Then comes your message, in numbered points.",
    scorpio: "You don't give up; you go quiet and come back better prepared.",
    sagittarius: "You start with a run-up and no plan, and you're cheerful about the bruises.",
    capricorn: "You get your way by still being there at six, when everyone else has gone home.",
    aquarius: "Someone says it can't be done that way, and there goes your weekend.",
    pisces: "You skip the fight, take the long way around and arrive at what you wanted without anyone noticing.",
  },
};

/** Haritadaki iki gezegen arasındaki açı: birleşme, uyumlu (üçgen, altmışlık), gergin (kare, karşıt). */
export const ACI_SOZU: Record<AciTuru, string> = {
  conjunction: "They always turn up together",
  trine: "They help each other without being asked",
  sextile: "They help each other without being asked",
  square: "They argue, and that's what gets you moving",
  opposition: "They argue, and that's what gets you moving",
};

/** Bugün ekranının Ay kartı: evre, sonra Ay'ın burcu (herkese aynı). */
export const EVRE: Record<AyEvresi, string> = {
  new: "The sky is blank tonight. Somewhere a new notebook is waiting for its very neat first page.",
  "waxing-crescent": "A thin slice of light, and yesterday's idea already has a name and a folder.",
  "first-quarter": "Half lit, half not, and both halves have an opinion about the plan.",
  "waxing-gibbous": "Almost full. One last small thing still needs fixing, and then one more.",
  full: "Everything is lit, including what was meant to wait until later.",
  "waning-gibbous": "The light steps back a little, and the story gets better each time it's told.",
  "last-quarter": "Half gone. Drawers, chats and old plans look surprisingly easy to clear out.",
  "waning-crescent": "Only a sliver left. Going to bed early sounds like a stroke of genius.",
};
export const AY_BURCU: Record<Isaret, string> = {
  aries: "Everyone answers a little too fast, and waiting in line feels twice as long.",
  taurus: "Everyone wants the good bread, the soft blanket and no phone calls.",
  gemini: "Everyone is talking, and at least one message goes to the wrong chat.",
  cancer: "Everyone gets a little homesick, and somebody ends up calling their mother.",
  leo: "Everyone wants to be asked how it went, and then asked again.",
  virgo: "Everyone suddenly sees the crumbs.",
  libra: "Everyone is so polite that nobody finds out where dinner is.",
  scorpio: "Everyone says “nothing”, and nobody believes it.",
  sagittarius: "Everyone is planning a trip, and a few have already looked at prices.",
  capricorn: "Everyone makes a list, and somebody color-codes it.",
  aquarius: "Everyone has a theory, and the theories improve as the evening goes on.",
  pisces: "Everyone is a little elsewhere, and songs get played twice.",
};

/** Geri giden gezegen: bu ay havada ne var (herkese aynı). */
export const GERI: Partial<Record<Cisim, string>> = {
  mercury: "Old messages turn up, files go missing and people get off at the wrong station. It does make for good stories.",
  venus: "People who haven't written in years suddenly ask how you are.",
  mars: "Everything takes one more attempt, getting angry included.",
  jupiter: "The big questions turn up at breakfast, before anyone has finished their coffee.",
  saturn: "Old promises come by and ask how things are going.",
  uranus: "From the outside nothing is happening. Inside, the furniture is being moved.",
  neptune: "The rose-colored glasses are off for a while, and a few things look surprisingly ordinary.",
  pluto: "Something is being cleared out quietly, like a basement: nobody sees it, and afterwards everything fits.",
};

/** Numeroloji: kişisel gün. */
export const GUN: Record<number, string> = {
  1: "Starting it yourself feels easier today than explaining it.",
  2: "Today you hear what people mean, not only what they say.",
  3: "Today the story comes out better than the event.",
  4: "Lists shrink today, and you enjoy it more than you'd admit.",
  5: "Today the usual way home feels like an insult.",
  6: "Today you're the one who notices that somebody hasn't eaten.",
  7: "Today you'd rather read about it than talk about it.",
  8: "Numbers, prices and deadlines look oddly friendly today.",
  9: "Finishing, giving back and throwing out go easier than usual today.",
};

/** Numeroloji: sayının tipi (uyum ekranında tek başına) ve sözü (yaşam yolu, doğum günü, ifade, ruh, kişilik). */
export const SAYI_TIPI: Record<number, string> = {
  1: "The leader", 2: "The peacemaker", 3: "The communicator", 4: "The builder", 5: "The adventurer", 6: "The nurturer",
  7: "The seeker", 8: "The achiever", 9: "The humanitarian", 11: "The intuitive", 22: "The master builder", 33: "The teacher",
};
export const SAYI: Record<number, string> = {
  1: "The leader: you'd rather do it wrong yourself than right by committee.",
  2: "The peacemaker: you've reworded other people's angry messages for them, and they were grateful.",
  3: "The communicator: you think out loud, and it comes out funnier than you meant.",
  4: "The builder: you read the instructions, keep the spare screws and know where they are.",
  5: "The adventurer: you always have a reason to try the other route, and by the time you arrive it's a good one.",
  6: "The nurturer: you ask if everyone got home, and you wait until they've all answered.",
  7: "The seeker: you look up one thing and come back two hours later with eleven.",
  8: "The achiever: you know what it cost, what it should have cost and when it pays off.",
  9: "The humanitarian: you say you've got no time and then help a stranger move.",
  11: "Master number 11, the intuitive: you know who's calling before you look, and you still act surprised.",
  22: "Master number 22, the master builder: other people have a dream; you have a dream, a floor plan and someone who knows a plumber.",
  33: "Master number 33, the teacher: people come to you for one answer and leave with soup and three.",
};

/** Vedik: Ay'ın 27 konağı (nakşatra), Aşvini'den Revati'ye. */
export const NAKSATRA = [
  "The swift healer: you're on the spot before anyone has said what happened, usually with a bandage.",
  "The bearer: you carry the heavy end of the sofa and most of the decisions.",
  "The blade: you cut cake, hair and excuses in one clean go.",
  "The red one: plants grow at your place, and guests stay longer than they'd planned.",
  "The seeker: you open the book, the fridge and the map, sure that what you mean is in there.",
  "The storm: you say what everyone was avoiding, and afterwards the air is better.",
  "The return of light: you lose trains, scarves and the thread, and all of it finds its way back to you.",
  "The nourisher: nobody leaves you hungry, and you remember who didn't like the onions.",
  "The coil: you notice what people do with their hands while they're telling you it's fine.",
  "The throne: you know your grandparents' stories better than your own calendar.",
  "The hammock: you can turn a short break into an afternoon, and other people join you.",
  "The patron: once you've said yes to someone, they can call at three in the morning, and they know it.",
  "The hand: you fix, fold, peel and shuffle while you listen, and you hear everything.",
  "The jewel: you turn the vase by a finger's width, and suddenly the whole room looks finished.",
  "The wind: you agree with everybody and then do it your way, kindly.",
  "The archway: you've had your eye on something for months, and you mention it as if it had just occurred to you.",
  "The lotus: your friends live in five cities, and all of them have slept on your sofa.",
  "The elder: even as a child you were the one who knew the emergency numbers by heart.",
  "The root: you ask why until somebody has to sit down.",
  "The invincible: you lose the discussion and win it the next morning, over coffee.",
  "Lasting victory: you don't hurry, you don't boast, and in the end it's your method they use.",
  "The ear: you quote people back to themselves years later, word for word, and they'd forgotten they said it.",
  "The drum: you tap on the table while you think, and soon the whole table thinks at your speed.",
  "The hundred healers: you've read up on it, you have a drawer for it, and you tell nobody until it has worked.",
  "The scorching pair: you're calm for a week and then rearrange the whole apartment in one evening.",
  "The deep one: you let the others finish, wait a little, and then one sentence settles it.",
  "The shepherd: you count heads on every trip, and you're the one who goes back for the scarf.",
];

/** Çin burcu: doğum yılının hayvanı ve elementinin kattığı ("{0} adds {1}."). */
export const HAYVAN: Record<Hayvan, string> = {
  rat: "You know where the good coffee, the short line and the spare charger are. People find out how useful that is at airports.",
  ox: "You finish it: slowly, without a speech, in the rain if you have to. Everyone else notices around the time they've given up themselves.",
  tiger: "You volunteer for the difficult phone call. Rules interest you mostly as a starting position.",
  rabbit: "You leave the party at the best moment, and everyone thinks you're still there. You don't lose arguments; you change the subject.",
  dragon: "You think in large sizes: the big pot, the long table, the whole city. “Just something small” is not a thing you've ever managed.",
  snake: "You've made up your mind before the meeting and let the others arrive at it by themselves. It takes forty minutes, and you don't look at the clock once.",
  horse: "You're packed in ten minutes and bored in eleven. Friends get a message from the road and a very good story afterwards.",
  goat: "You make any rented room look like yours by the evening. You worry that someone might be cold and bring three blankets for two people.",
  monkey: "You fix it with tape, a paper clip and a theory. It holds for years, and nobody else is allowed to touch it.",
  rooster: "You say what's wrong with the plan before it's been read out. You're dressed for the occasion too, and you're right about the parking.",
  dog: "You take your friend's side first and ask what happened in the car. That's when they hear what you really think.",
  pig: "You order for the table, and the table is happy. You believe people the first time, and often the second.",
};
export const CIN_ELEMENT: Record<CinElement, string> = {
  wood: "one more plan to a plan that was finished",
  fire: "volume, jokes and too many candles",
  earth: "a second helping and the neighbors' spare key",
  metal: "a short, clear no where others write three paragraphs",
  water: "a way around almost anything",
};

/** BaZi gün ustası: imgesi ve sözü. */
export const GUN_USTASI: Record<Gok, [string, string]> = {
  jia: ["The tall tree", "You stand where you stand. People arrange themselves around it and later say it was their idea."],
  yi: ["The flowering vine", "You find the gap in the fence, the friend of a friend and the later deadline."],
  bing: ["The sun", "You say good morning to the whole bus. People who got up badly are a little annoyed with you, and then they aren't."],
  ding: ["The candle flame", "You make one person at the table feel like the only one there, and you remember what they told you."],
  wu: ["The mountain", "You don't move much in an argument. In the end people come over to your side to get out of the wind."],
  ji: ["The fertile field", "Things grow around you: basil, interns, other people's ideas. You rarely put your name on them."],
  geng: ["The sword", "You say it straight, to the person's face, and then you help them carry the consequences."],
  xin: ["The jewel", "You notice the one crooked seam. You also know exactly which of your things nobody is allowed to borrow."],
  ren: ["The ocean", "You start five things at once, and three of them turn out to be connected."],
  gui: ["The rain", "You say something quiet in passing, and a week later it turns up in other people's decisions."],
};

/** Nine Star Ki: yıl yıldızının adı (önüne numarası yazılır) ve sözü. */
export const DOKUZ_YILDIZ: Record<number, [string, string]> = {
  1: ["White Water", "You fit in at every table and keep your own opinion in your coat pocket."],
  2: ["Black Earth", "You're the one who stays to do the dishes, and you hear the best conversations that way."],
  3: ["Jade Wood", "You start talking on the stairs, and by the time you're in the room the plan is made."],
  4: ["Green Wood", "You talk people into things so kindly that they thank you for the idea."],
  5: ["Yellow Earth", "Wherever you sit down turns into the middle of the table."],
  6: ["White Metal", "You're there on the minute, and you've noticed who isn't."],
  7: ["Red Metal", "You know the best dessert in town and someone who'd come along right now."],
  8: ["White Earth", "You let them discuss it for an hour, and then it stays the way you said at the start."],
  9: ["Purple Fire", "You have the idea, the outfit and the first guests before the party has a date."],
};

/** Maya gün işareti (Tzolk'in) sözü. */
export const MAYA: Record<MayaGunu, string> = {
  imix: "You like beginnings best: the empty fridge, the new key, the first morning.",
  ik: "You carry news from one table to the next, and it arrives in better shape than it left.",
  akbal: "Your best ideas come at two in the morning, and some of them still hold up at breakfast.",
  kan: "You put avocado pits in water, and one of them really is a tree now.",
  chikchan: "Your stomach knows first, and your head comes along later with the reasons.",
  kimi: "You're good at last days: you pack, hug everyone once and don't turn around.",
  manik: "You put a hand on someone's shoulder at exactly the right moment and say nothing.",
  lamat: "You move two candles, and suddenly it's an evening.",
  muluk: "You cry quickly, laugh right after and feel better than everyone who held it in.",
  ok: "You walk people home, even when it's the wrong direction for you.",
  chuwen: "You make a hat out of the instructions, and the shelf still stands.",
  eb: "You take the stairs, the detour and somebody's heavy bag.",
  ben: "You bring a toothbrush and a plant, and suddenly it's home.",
  ix: "You've been in the room for ten minutes before anyone hears you, and by then you know everything.",
  men: "You see the whole plan from above and leave your keys on the table.",
  kib: "You forgive people properly, and you still remember the date.",
  kaban: "You keep running into people you were just thinking about, and by now you're hardly surprised.",
  etznab: "You say the true thing first and look for the nice wording on the way.",
  kawak: "You arrive with noise, luggage and three stories, and afterwards everybody is awake.",
  ajaw: "People move their chairs a little closer to yours without noticing.",
};

/** Kelt ağacı (Graves takvimi) sözü. */
export const KELT: Record<KeltAgaci, string> = {
  birch: "You sign up first and read the small print at home.",
  rowan: "You have a feeling about people at the door, and it's usually right by dessert.",
  ash: "You look out of the window for a while and come back with a connection nobody saw.",
  alder: "You cross the wobbly bridge first and shout back that it's fine.",
  willow: "You have a playlist for every mood, and you know when the Moon is full without looking.",
  hawthorn: "You stay calm for so long that people forget you have a temper, and then they're surprised.",
  oak: "You're the one they call when something heavy has to be carried.",
  holly: "You take over when nobody else does, and you hand it back tidier than it was.",
  hazel: "You know one odd fact about everything, and somebody is always glad of it.",
  vine: "You taste it, tilt your head and know what's missing.",
  ivy: "You still have friends from first grade, and you know their parents' phone number by heart.",
  reed: "You ask the one question that makes the story fall apart, and you ask it very politely.",
  elder: "You turn up late, leave whenever you like and are missed both times.",
};
