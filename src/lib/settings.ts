import type { Settings } from "./types";
import { db } from "./db";
import { SettingsModel } from "./models";

export const DEFAULT_SETTINGS: Settings = {
  announcements: [
    { en: "Free delivery over EGP 1,500", ar: "شحن مجاني للطلبات فوق 1,500 ج.م" },
    { en: "Pay cash when it arrives", ar: "ادفع كاش لما الأوردر يوصل" },
    { en: "14 days to exchange or return", ar: "14 يوم للاستبدال أو الاسترجاع" },
  ],
  freeShippingOver: 1500,
  whatsapp: "01000000000",
  zones: {
    cairo: { fee: 55, minDays: 1, maxDays: 3 },
    delta: { fee: 65, minDays: 2, maxDays: 4 },
    canal: { fee: 70, minDays: 2, maxDays: 4 },
    upper: { fee: 85, minDays: 3, maxDays: 6 },
    frontier: { fee: 100, minDays: 4, maxDays: 7 },
  },
};

export async function getSettings(): Promise<Settings> {
  await db();
  const doc = await SettingsModel.findById("store").lean();
  return { ...DEFAULT_SETTINGS, ...(doc?.data ?? {}) };
}
