// iPhone'un izin pencerelerindeki açıklamalar (Info.plist'teki NS...UsageDescription). Uygulama bunları göstermez; t() ile
// burada durmaları çeviri işinin onları da her dile çevirmesi içindir. store-kit/scripts/izin-metinleri.mjs sözlüklerden
// her dil için ios/App/App/<dil>.lproj/InfoPlist.strings yazar. İngilizcesi Info.plist'tekiyle birebir aynı kalmalı
// (test/izinler.test.ts denetler).
import { t } from "../dil/dil";

export const izinMetinleri = () => ({
  NSCameraUsageDescription: t("During a live reading your guide sees your cup, tea leaves, cards, coins or open hand through the camera. Mantia doesn't record the video."),
  NSMicrophoneUsageDescription: t("So you can talk with your guide during a live reading. Mantia doesn't record your voice."),
  NSPhotoLibraryAddUsageDescription: t("To save your star map or reading card to your photos when you choose to."),
});
