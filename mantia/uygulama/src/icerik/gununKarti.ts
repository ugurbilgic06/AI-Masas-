// Günün kartının tek cümlelik sözü (büyük arkana). Kehanet değil, güne bakılacak bir yer. Kaynak İngilizce, t() ile çevrilir.

import { m, t } from "../dil/dil";
import type { BUYUK } from "../okuma/tarot";

const SOZ: Record<(typeof BUYUK)[number], string> = {
  fool: m("Set out before the plan is perfect."),
  magician: m("Everything you need is already on the table."),
  "high-priestess": m("Listen first. The answer is a quiet one."),
  empress: m("Water what you'd like to see grow."),
  emperor: m("One clear rule makes the day lighter."),
  hierophant: m("Ask someone who has done it before."),
  lovers: m("Choose it, then say it out loud."),
  chariot: m("Pick one direction and hold the reins."),
  strength: m("A gentle hand gets further today."),
  hermit: m("Keep a little time for yourself."),
  "wheel-of-fortune": m("Things are turning. Notice which way."),
  justice: m("Be fair, to yourself as well."),
  "hanged-man": m("Look at it upside down before you decide."),
  death: m("Let something finished be finished."),
  temperance: m("A little of each, and slowly."),
  devil: m("Which habit is choosing for you?"),
  tower: m("Look at the crack before you paint over it."),
  star: m("Give your hope one small job."),
  moon: m("It doesn't have to be clear yet."),
  sun: m("Enjoy it in broad daylight."),
  judgement: m("Answer the call you keep putting off."),
  world: m("A circle closes. Take a bow."),
};

export const gununSozu = (kart: string): string => t(SOZ[kart as keyof typeof SOZ] ?? "");
