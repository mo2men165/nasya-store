import { randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { db } from "../src/lib/db";
import { GOVERNORATES } from "../src/lib/egypt";
import { AdminModel, OrderModel, ProductModel, PromoModel, ReviewModel, SettingsModel } from "../src/lib/models";
import { DEFAULT_SETTINGS } from "../src/lib/settings";
import type { Category, Gender, OrderStatus } from "../src/lib/types";

const PHOTOS: Record<string, string> = {
  whiteTee: "1521572163474-6864f9cf17ab", whiteTee2: "1586790170083-2f9ceadc732d", whiteTee3: "1622445275463-afa2ab738c34",
  blackTee: "1618517351616-38fb9c5210c6", blackTee2: "1571455786673-9d9d6c194f90", oliveTee: "1519058082700-08a0b56da9b4",
  greyHood: "1556821840-3a63f95609a7", orangeHood: "1509942774463-acf339cf87d5", whiteHood: "1620799140188-3b2a02fd9a77",
  navyCrew: "1614975059251-992f11792b9f", whiteCrew: "1620799140408-edc6dcb6d633", orangeCrew: "1578587018452-892bacefd3f2",
  yellowSet: "1515886657613-9f3515b0c78f", bomber: "1591047139829-d91aecb6caea", parka: "1548883354-94bcfe321cbb",
  darkDenim: "1611312449408-fcece27cdbb7", lightDenim: "1516257984-b1b4d707412e", blueDenimW: "1517841905240-472988babdf9",
  leather: "1551028719-00167b16eac5", leather2: "1520975954732-35dd22299614", brownLeather: "1487222477894-8943e31ef7b2",
  stitchTee: "1622519407650-3df9883f76a5", longSleeve: "1614495039153-e9cd13240469", printTee: "1576566588028-4147f3842f27",
  backTee: "1564859228273-274232fdb516", pinkTee: "1622470953794-aa9c70b0fb9d", peaceM: "1503341504253-dff4815485f1", peaceW: "1503342217505-b0a15ec3261c",
  chinos: "1473966968600-fa801b869a1a", cargo: "1552902865-b72c031ac5ea", easy: "1506629082955-511b1aa562c8", pinkPants: "1594633312681-425c7b97ccd1",
  leggings: "1538805060514-97d9cc17730c", hiDenim: "1598554747436-c9293d6a588f", straight: "1624378439575-d8705ad7ae80", dShorts: "1591195853828-11db59a44f6b",
  whiteCap: "1588850561407-ed78c282e89b", greyCap: "1521369909029-2afed882baee", iceCap: "1575428652377-a2d80e2277fc", beanies: "1576871337632-b9aef4c17ab9",
  backpack: "1553062407-98eeb64c6a62", tote: "1544816155-12df9643f363", raglan: "1492447166138-50c3889fccb1", patched: "1541099649105-f69ad21f3246",
};
const url = (k: string) => {
  if (!PHOTOS[k]) throw new Error(`No photo called ${k}`);
  return `https://images.unsplash.com/photo-${PHOTOS[k]}`;
};

const C: Record<string, [string, string, string]> = {
  white: ["White", "أبيض", "#f4f3ef"], black: ["Black", "أسود", "#17171a"], olive: ["Olive", "زيتي", "#4b5a33"], grey: ["Grey", "رمادي", "#9aa3a8"],
  orange: ["Orange", "برتقالي", "#f26a1b"], navy: ["Navy", "كحلي", "#1d2740"], yellow: ["Yellow", "أصفر", "#f3c022"], rust: ["Rust", "نحاسي", "#b8623c"],
  indigo: ["Indigo", "جينز غامق", "#2f3b59"], blue: ["Light blue", "أزرق فاتح", "#7fa3c4"], brown: ["Brown", "بني", "#6b4a3e"], charcoal: ["Charcoal", "فحمي", "#3c3d40"],
  sand: ["Sand", "رملي", "#d9cfc0"], pink: ["Pink", "وردي", "#d79bb8"], khaki: ["Khaki", "كاكي", "#9a8762"], teal: ["Teal", "تركواز", "#1f7890"],
};

const TOPS = ["S", "M", "L", "XL", "XXL"], WTOPS = ["XS", "S", "M", "L"], WAIST = ["30", "32", "34", "36"], WWAIST = ["28", "30", "32", "34"], ONE = ["One size"];
type Row = [string, string, Category, Gender, number, number | null, Record<string, string[]>, string[], [string, string], [string, string], boolean, string, string];
const OVERSIZED: [string, string] = ["Oversized fit", "قصّة واسعة"], REGULAR: [string, string] = ["Regular fit", "قصّة عادية"], RELAXED: [string, string] = ["Relaxed fit", "قصّة مريحة"], SLIM: [string, string] = ["Slim fit", "قصّة ضيقة"];
const COTTON: [string, string] = ["100% cotton, 220 gsm", "قطن 100%، 220 جم"], FLEECE: [string, string] = ["Brushed cotton fleece, 380 gsm", "قطن ملتون مبطّن، 380 جم"], DENIM: [string, string] = ["100% cotton denim", "دنيم قطن 100%"];

const ROWS: Row[] = [
  ["Corner Hoodie", "هودي الناصية", "hoodies", "unisex", 1190, null, { orange: ["orangeHood"], grey: ["greyHood"], white: ["whiteHood"] }, TOPS, OVERSIZED, FLEECE, true, "Heavy fleece, a hood that holds its shape and a pocket deep enough for your phone.", "ملتون تقيل، كابيشو ثابت وجيب يشيل الموبايل براحته."],
  ["Everyday Tee", "تيشيرت كل يوم", "tees", "men", 450, null, { white: ["whiteTee", "whiteTee2", "whiteTee3"], black: ["blackTee", "blackTee2"], olive: ["oliveTee"] }, TOPS, REGULAR, COTTON, false, "The tee you reach for first. Thick enough not to show through, soft from the first wear.", "أول تيشيرت إيدك بتروح له. مش شفاف، وناعم من أول لبسة."],
  ["Sunny Court Set", "طقم ملعب", "hoodies", "women", 1690, 1990, { yellow: ["yellowSet"] }, WTOPS, RELAXED, FLEECE, true, "Cropped hoodie and matching joggers. Wear them together or split them up.", "هودي قصير وبنطلون من نفس اللون. البسيهم مع بعض أو كل واحد لوحده."],
  ["Rooftop Bomber", "بومبر السطوح", "jackets", "unisex", 1450, 1790, { rust: ["bomber"] }, TOPS, REGULAR, ["Water-repellent nylon", "نايلون مقاوم للمية"], true, "A light layer for Cairo evenings, with ribbed cuffs and a clean zip front.", "طبقة خفيفة لليل القاهرة، بأساور ريب وسوستة نضيفة."],
  ["Contrast Stitch Tee", "تيشيرت خياطة ظاهرة", "tees", "men", 550, null, { charcoal: ["stitchTee"] }, TOPS, OVERSIZED, COTTON, true, "Boxy, washed black, with light stitching that traces every seam.", "قصّة بوكسي بلون مغسول، وخياطة فاتحة على كل حرف."],
  ["Peace Graphic Tee", "تيشيرت سلام", "tees", "unisex", 520, null, { black: ["peaceM", "peaceW"] }, TOPS, REGULAR, COTTON, false, "Skeleton hand, big attitude. Screen-printed so it won't crack.", "رسمة إيد وشخصية قوية. طباعة سلك سكرين مش بتتشقق."],
  ["Downtown Denim Jacket", "جاكيت جينز وسط البلد", "jackets", "unisex", 1390, null, { blue: ["lightDenim", "blueDenimW"], indigo: ["darkDenim"] }, TOPS, REGULAR, DENIM, false, "Throw it over a hoodie or a tee. It gets better every winter.", "على هودي أو تيشيرت. كل شتا بيبقى أحلى."],
  ["Night Biker", "جاكيت بايكر", "jackets", "men", 2450, 2890, { black: ["leather", "leather2"], brown: ["brownLeather"] }, TOPS, SLIM, ["Vegan leather, quilted lining", "جلد صناعي ببطانة مضرّبة"], false, "Heavy zips, sharp collar and a warm quilted lining.", "سوست تقيلة، ياقة حادة وبطانة دافية."],
  ["Storm Parka", "باركا المطر", "jackets", "men", 1950, null, { olive: ["parka"] }, TOPS, RELAXED, ["Waxed cotton blend", "خليط قطن مشمّع"], true, "Four pockets, a proper hood, and rain rolls right off.", "أربع جيوب، كابيشو حقيقي، والمطر مش بيعدّي."],
  ["Campus Crewneck", "سويت شيرت الجامعة", "hoodies", "unisex", 890, 1090, { navy: ["navyCrew"], white: ["whiteCrew"] }, TOPS, REGULAR, FLEECE, false, "For the 8 a.m. lecture. Soft inside, tidy outside.", "لمحاضرة الساعة 8. ناعم من جوه ومهندم من بره."],
  ["Clementine Sweatshirt", "سويت شيرت يوسفي", "hoodies", "women", 850, null, { orange: ["orangeCrew"] }, WTOPS, RELAXED, FLEECE, true, "The brightest thing in your wardrobe, cut loose through the arms.", "أكتر حاجة منوّرة في دولابك، وواسع من الكم."],
  ["Khaki Chino Jogger", "بنطلون تشينو جوجر", "bottoms", "men", 790, null, { khaki: ["chinos"] }, WAIST, SLIM, ["98% cotton, 2% elastane", "98% قطن، 2% ليكرا"], false, "Looks like a chino, moves like a jogger.", "شكله تشينو وراحته جوجر."],
  ["Metro Cargo", "كارجو المترو", "bottoms", "women", 890, null, { black: ["cargo"] }, WWAIST, RELAXED, ["Cotton twill", "قطن تويل"], true, "Pockets for everything you carry across the city.", "جيوب لكل اللي بتشيليه وانتي بتلفّي البلد."],
  ["Straight Jeans", "جينز ستريت", "bottoms", "men", 950, 1150, { indigo: ["straight"] }, WAIST, REGULAR, DENIM, false, "Dark wash, straight leg, no rips. Goes with everything here.", "غسلة غامقة ورجل مستقيمة من غير قطع. ماشي مع كل حاجة."],
  ["High-Rise Jeans", "جينز هاي ويست", "bottoms", "women", 990, null, { blue: ["hiDenim"] }, WWAIST, REGULAR, DENIM, false, "Sits high, falls straight and works with cropped or long tops.", "وسط عالي ورجل مستقيمة، ماشي مع القصير والطويل."],
  ["Patchwork Jeans", "جينز باتشات", "bottoms", "women", 1090, 1290, { charcoal: ["patched"] }, WWAIST, RELAXED, DENIM, false, "Every patch is stitched by hand, so no two pairs match.", "كل باتش متخيّط يدوي، فمفيش اتنين زي بعض."],
  ["Easy Pull-On Pants", "بنطلون أستك مريح", "bottoms", "women", 650, null, { teal: ["easy"] }, WTOPS, RELAXED, ["Cotton jersey", "قطن جيرسيه"], false, "Elastic waist, real pockets, zero effort.", "وسط أستك وجيوب حقيقية من غير أي مجهود."],
  ["Soft Cuffed Trousers", "بنطلون بأساور", "bottoms", "women", 750, null, { pink: ["pinkPants"] }, WTOPS, RELAXED, ["Viscose blend", "خليط فيسكوز"], false, "Drapes like a dress pant and cuffs like a jogger.", "نازل زي الكلاسيك وبأساور زي الجوجر."],
  ["Stride Leggings", "ليجن رياضي", "bottoms", "women", 590, null, { teal: ["leggings"] }, WTOPS, SLIM, ["Nylon and elastane", "نايلون وليكرا"], false, "High waist, squat-proof and quick to dry.", "وسط عالي، مش بيشفّ وبينشف بسرعة."],
  ["Sahel Denim Shorts", "شورت جينز الساحل", "bottoms", "women", 550, 690, { blue: ["dShorts"] }, WWAIST, REGULAR, DENIM, false, "Made for the coast. Rolled hem, light wash.", "معمول للساحل. حرف مطوي وغسلة فاتحة."],
  ["Slim Long Sleeve", "تيشيرت كم طويل", "tees", "men", 520, null, { charcoal: ["longSleeve"] }, TOPS, SLIM, ["Cotton rib", "قطن ريب"], false, "A close-fitting base layer that looks good alone.", "طبقة أولى مظبوطة على الجسم وشكلها حلو لوحدها."],
  ["Raglan Tee", "تيشيرت راجلان", "tees", "men", 490, null, { grey: ["raglan"] }, TOPS, REGULAR, COTTON, false, "Three-quarter sleeves in contrast black.", "كم تلات تربع بلون أسود."],
  ["Original Print Tee", "تيشيرت أوريجينال", "tees", "unisex", 520, null, { sand: ["printTee"] }, TOPS, REGULAR, COTTON, true, "A big blue print on washed sand cotton.", "طباعة زرقا كبيرة على قطن رملي."],
  ["Lighthouse Back-Print Tee", "تيشيرت الفنار", "tees", "men", 520, 620, { white: ["backTee"] }, TOPS, OVERSIZED, COTTON, false, "Plain in front. The story's on the back.", "سادة من قدّام والحكاية في الضهر."],
  ["Pink Pocket Tee", "تيشيرت بينك", "tees", "men", 480, null, { pink: ["pinkTee"] }, TOPS, REGULAR, COTTON, false, "Washed pink that works with black, navy and denim.", "بينك هادي ماشي مع الأسود والكحلي والجينز."],
  ["Corner Cap", "كاب الناصية", "accessories", "unisex", 320, null, { charcoal: ["greyCap"], white: ["whiteCap"], sand: ["iceCap"] }, ONE, ["Adjustable", "مقاس قابل للتعديل"], ["Washed cotton", "قطن مغسول"], false, "Low profile, soft brim and an adjustable strap.", "كاب واطي بحافة مرنة وحزام بيتعدّل."],
  ["Rib Beanie", "آيس كاب ريب", "accessories", "unisex", 250, null, { pink: ["beanies"] }, ONE, ["Stretch fit", "بيتمدّد"], ["Acrylic rib", "أكريليك ريب"], true, "Warm rib knit with a deep turn-up.", "تريكو ريب دافي بحرف مطوي."],
  ["City Backpack", "شنطة ضهر", "accessories", "unisex", 1150, 1350, { navy: ["backpack"] }, ONE, ["18 litres", "18 لتر"], ["Recycled polyester", "بوليستر معاد تدويره"], false, "Padded for a 15-inch laptop, with a pocket that sits against your back.", "مبطّنة للابتوب 15 بوصة وبجيب سري ناحية الضهر."],
  ["Carry-All Tote", "توت باج", "accessories", "unisex", 280, null, { khaki: ["tote"] }, ONE, ["One size", "مقاس واحد"], ["Heavy canvas", "قماش كانفاس تقيل"], false, "Books, groceries, gym kit. It can take it.", "كتب، طلبات، هدوم الجيم. تستحمل."],
];

// Small seeded generator, so every seed gives the same demo shop.
let state = 20260;
const rnd = () => ((state = (state * 48271) % 2147483647) / 2147483647);
const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1));
const pick = <T,>(a: T[]) => a[int(0, a.length - 1)];

/** Creates the first admin only. Later changes to the variables do not change an existing password. */
async function ensureAdmin() {
  if (await AdminModel.countDocuments()) return;
  const email = process.env.ADMIN_EMAIL, password = process.env.ADMIN_PASSWORD;
  if (!email || !password) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD before seeding.");
  await AdminModel.create({ email, passwordHash: await bcrypt.hash(password, 10) });
  console.log(`Created admin ${email}`);
}

async function main() {
  await db();
  const reset = process.argv.includes("--reset");
  if (!reset) await ensureAdmin();
  if (!reset && (await ProductModel.countDocuments())) {
    console.log("Database already has products; nothing seeded. Use `npm run seed -- --reset` to wipe and start again.");
    return;
  }
  if (reset && process.env.NODE_ENV === "production") throw new Error("Refusing to reset a production database.");
  if (reset) await Promise.all([ProductModel, OrderModel, PromoModel, ReviewModel, SettingsModel, AdminModel].map((m) => m.deleteMany({})));
  await Promise.all([ProductModel, OrderModel, PromoModel, ReviewModel, AdminModel].map((m) => m.init()));
  await ensureAdmin();

  const now = Date.now(), DAY = 86400000;
  const products = await ProductModel.create(
    ROWS.map(([en, ar, category, gender, price, compareAt, colors, sizes, fit, fabric, fresh, dEn, dAr], n) => {
      const slug = en.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      return {
        slug, name: { en, ar }, description: { en: dEn, ar: dAr }, fit: { en: fit[0], ar: fit[1] }, fabric: { en: fabric[0], ar: fabric[1] },
        category, gender, price, compareAt, fresh,
        colors: Object.entries(colors).map(([key, images]) => ({ key, name: { en: C[key][0], ar: C[key][1] }, hex: C[key][2], images: images.map(url) })),
        variants: Object.keys(colors).flatMap((c) => sizes.map((size) => {
          const r = rnd();
          return { color: c, size, sku: `${slug}-${c}-${size}`.toUpperCase().replace(/ /g, ""), stock: r < 0.08 ? 0 : r < 0.2 ? int(1, 4) : int(8, 45) };
        })),
        createdAt: new Date(now - (fresh ? n : n + 30) * DAY),
      };
    }),
  );

  const first = ["Ahmed", "Mariam", "Youssef", "Nour", "Omar", "Salma", "Karim", "Habiba", "Ziad", "Farida", "Seif", "Malak"];
  const last = ["Hassan", "Adel", "Mostafa", "Samir", "Fathy", "Gamal", "Nabil", "Sherif"];
  const people = Array.from({ length: 34 }, (_, i) => ({
    name: `${pick(first)} ${pick(last)}`, phone: `01${pick(["0", "1", "2", "5"])}0000${String(1000 + i)}`, altPhone: "",
    governorate: rnd() < 0.55 ? pick(["cairo", "giza"]) : pick(GOVERNORATES).key, city: "Demo district", address: `${int(1, 90)} Demo Street, floor ${int(1, 9)}`, notes: "",
  }));
  const sold = new Map<string, number>();
  const orders = Array.from({ length: 96 }, (_, i) => {
    const age = Math.pow(rnd(), 1.25) * 30;
    const createdAt = new Date(now - age * DAY);
    const items = Array.from({ length: int(1, 3) }, () => {
      const p = products[Math.floor(Math.pow(rnd(), 1.6) * products.length)];
      const v = pick([...p.variants]) as { color: string; size: string; sku: string };
      const c = p.colors.find((x: { key: string }) => x.key === v.color);
      return { productId: String(p._id), slug: p.slug, name: p.name, image: c.images[0], color: v.color, colorName: c.name, size: v.size, sku: v.sku, price: p.price, qty: rnd() < 0.15 ? 2 : 1 };
    });
    const customer = pick(people);
    const subtotal = items.reduce((s, x) => s + x.price * x.qty, 0);
    const zone = GOVERNORATES.find((g) => g.key === customer.governorate)!.zone;
    const shipping = subtotal >= DEFAULT_SETTINGS.freeShippingOver ? 0 : DEFAULT_SETTINGS.zones[zone].fee;
    const r = rnd();
    const status: OrderStatus = age < 1 ? "pending" : age < 2 ? (r < 0.4 ? "pending" : "confirmed") : age < 5 ? "shipped" : r < 0.08 ? "refused" : r < 0.13 ? "cancelled" : "delivered";
    const path: OrderStatus[] = status === "cancelled" ? ["pending", "cancelled"] : status === "refused" ? ["pending", "confirmed", "shipped", "refused"] : (["pending", "confirmed", "shipped", "delivered"] as OrderStatus[]).slice(0, ["pending", "confirmed", "shipped", "delivered"].indexOf(status) + 1);
    const step = Math.min(1.2, age / Math.max(1, path.length));
    if (status !== "cancelled" && status !== "refused") items.forEach((x) => sold.set(x.productId, (sold.get(x.productId) ?? 0) + x.qty));
    return {
      number: `N-DEMO${String(i + 1).padStart(2, "0")}`, token: randomBytes(18).toString("base64url"), requestId: `seed-${i}`, lang: rnd() < 0.5 ? "ar" : "en", customer, items,
      subtotal, discount: 0, shipping, total: subtotal + shipping, status, history: path.map((s, k) => ({ status: s, at: new Date(+createdAt + k * step * DAY) })), createdAt,
    };
  });
  await OrderModel.create(orders);
  for (const [id, n] of sold) await ProductModel.updateOne({ _id: id }, { sold: n });

  const lines: [number, string, "small" | "true" | "large"][] = [
    [5, "Sample review: heavier than I expected, in a good way.", "true"], [4, "Sample review: great colour, size up if you like it loose.", "small"],
    [5, "تقييم تجريبي: الخامة ممتازة والمقاس مظبوط.", "true"], [4, "تقييم تجريبي: وصل بسرعة وشكله زي الصور.", "true"], [3, "Sample review: nice, but runs a bit long.", "large"],
  ];
  const seen = new Set<string>();
  for (const o of orders.filter((x) => x.status === "delivered")) {
    for (const i of o.items) {
      const key = o.number + i.productId;
      if (seen.has(key) || rnd() < 0.45) continue;
      seen.add(key);
      const [rating, body, fit] = pick(lines);
      await ReviewModel.create({ productId: i.productId, productName: i.name, orderNumber: o.number, name: o.customer.name.split(" ")[0], rating, body, fit, status: rnd() < 0.88 ? "approved" : "pending" });
    }
  }
  for (const s of await ReviewModel.aggregate([{ $match: { status: "approved" } }, { $group: { _id: "$productId", avg: { $avg: "$rating" }, n: { $sum: 1 } } }])) {
    await ProductModel.updateOne({ _id: s._id }, { rating: Math.round(s.avg * 10) / 10, reviewCount: s.n });
  }

  await PromoModel.create([
    { code: "NASYA10", type: "percent", value: 10, minSubtotal: 500 },
    { code: "FREESHIP", type: "shipping", minSubtotal: 700, maxUses: 200 },
  ]);
  await SettingsModel.create({ _id: "store", data: DEFAULT_SETTINGS });
  console.log(`Seeded ${products.length} products and ${orders.length} orders.`);
}

main().catch((e) => { console.error(e); process.exitCode = 1; }).finally(() => mongoose.disconnect());
