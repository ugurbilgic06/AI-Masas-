// iPhone izin pencerelerinin yazıları (store-kit/ios/App/App/Info.plist). Uygulamada gösterilmez; burada t() ile anılır
// ki arayüz çevirisine girsin. araclar/izinler.mjs çevirileri her dilin InfoPlist.strings dosyasına yazar; telefonun
// dili hangisiyse izin penceresi o dilde çıkar.
import { t } from "../dil/dil";

export const izinMetinleri = () => ({
  NSCameraUsageDescription: t("Şefle pişirirken şef kameradan tencereni ve ellerini görür, adım adım yönlendirir. Sofrato görüntüyü kaydetmez."),
  NSMicrophoneUsageDescription: t("Şefe sesle soru sorabilmen için mikrofon kullanılır. Sofrato sesi kaydetmez."),
  NSPhotoLibraryAddUsageDescription: t("Pişirdiğin yemeğin paylaşım kartını istersen fotoğraflarına kaydetmek için."),
});
