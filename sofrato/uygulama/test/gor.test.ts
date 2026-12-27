import { describe, expect, it } from "vitest";
import { baglantiBul, platformAdi } from "../src/icerik/gor";

describe("baglantiBul", () => {
  it("TikTok, YouTube, Instagram ve site bağlantısını tanır", () => {
    expect(baglantiBul("https://www.tiktok.com/@a/video/123")?.platform).toBe("tiktok");
    expect(baglantiBul("https://vm.tiktok.com/ZMabc/")?.platform).toBe("tiktok");
    expect(baglantiBul("https://youtu.be/kQM4UuL0cLg")?.platform).toBe("youtube");
    expect(baglantiBul("https://www.youtube.com/shorts/kQM4UuL0cLg")?.platform).toBe("youtube");
    expect(baglantiBul("https://www.instagram.com/reel/C-5ymDDPHWC/?igsh=x")?.platform).toBe("instagram");
    const w = baglantiBul("https://yemek.com/tarif/karniyarik/");
    expect(w?.platform).toBe("web");
    expect(w?.alan).toBe("yemek.com");
  });
  it("açıklamanın içindeki bağlantıyı ve sondaki noktalamayı ayırır", () => {
    const b = baglantiBul("Bu tarife bak: https://www.tiktok.com/@a/video/123. Çok güzel!");
    expect(b?.url).toBe("https://www.tiktok.com/@a/video/123");
    expect(b?.ham).toBe("https://www.tiktok.com/@a/video/123.");
  });
  it("şemasız platform adresini kabul eder", () => {
    expect(baglantiBul("www.instagram.com/p/C-213gVvo12/")?.url).toBe("https://www.instagram.com/p/C-213gVvo12/");
  });
  it("bağlantı yoksa boş", () => {
    expect(baglantiBul("2 su bardağı un, 1 yumurta")).toBeNull();
    expect(baglantiBul("")).toBeNull();
  });
  it("platform adları", () => {
    expect(platformAdi("tiktok")).toBe("TikTok");
    expect(platformAdi("web")).toBe("");
    expect(platformAdi("bilinmez")).toBe("");
  });
});
