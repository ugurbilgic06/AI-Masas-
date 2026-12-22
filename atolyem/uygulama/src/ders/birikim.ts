// Hoca bağlı değilken söylenenler. Mikrofonun son parçaları tutulur, hoca bağlanınca ona gider: "Hocam, bu ilmek doğru
// mu?" diye seslenen kullanıcı soruyu ikinci kez sormaz. Parça 100 ms'dir.

/** Hoca beklerken tutulan parça: sesle dönmek için gereken sözün başı içinde kalır. */
export const BEKLERKEN = 20;
const EN_COK = 150;
/** Sözün başından önce verilen parça. */
const ONCESI = 5;
/** Bu kadar parçada net ses yoksa konuşulmuş sayılmaz. */
const SOZ = 3;

export class SesBirikimi {
  private parcalar: { pcm: ArrayBuffer; net: boolean }[] = [];

  ekle(pcm: ArrayBuffer, net: boolean, enCok = EN_COK) {
    this.parcalar.push({ pcm, net });
    this.parcalar.splice(0, this.parcalar.length - enCok);
  }

  /** Bir şey söylendi mi? */
  get soz() {
    return this.parcalar.filter((x) => x.net).length >= SOZ;
  }

  /** Biriken sözü verir ve boşalır; konuşulmadıysa boş döner. */
  al(): ArrayBuffer[] {
    const p = this.soz ? this.parcalar : [];
    this.bosalt();
    return p.slice(Math.max(0, p.findIndex((x) => x.net) - ONCESI)).map((x) => x.pcm);
  }

  bosalt() {
    this.parcalar = [];
  }
}
