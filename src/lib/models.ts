import mongoose, { Schema, type Model } from "mongoose";
import { CATEGORIES, GENDERS, ORDER_STATUSES } from "./types";

const text = { en: { type: String, default: "" }, ar: { type: String, default: "" } };
const sub = { _id: false };

const productSchema = new Schema(
  {
    slug: { type: String, required: true, unique: true },
    name: text,
    description: text,
    fit: text,
    fabric: text,
    category: { type: String, enum: CATEGORIES, required: true, index: true },
    gender: { type: String, enum: GENDERS, required: true },
    price: { type: Number, required: true, min: 0 },
    compareAt: { type: Number, default: null },
    colors: [new Schema({ key: String, name: text, hex: String, images: [String] }, sub)],
    variants: [new Schema({ color: String, size: String, sku: String, stock: { type: Number, min: 0, default: 0 } }, sub)],
    fresh: { type: Boolean, default: false },
    active: { type: Boolean, default: true, index: true },
    sold: { type: Number, default: 0 },
    rating: { type: Number, default: 0 },
    reviewCount: { type: Number, default: 0 },
  },
  { timestamps: true },
);

const orderSchema = new Schema(
  {
    number: { type: String, unique: true, required: true },
    token: { type: String, unique: true, required: true },
    requestId: { type: String, unique: true, required: true },
    lang: { type: String, default: "en" },
    customer: { name: String, phone: { type: String, index: true }, altPhone: String, governorate: String, city: String, address: String, notes: String },
    items: [
      new Schema(
        { productId: String, slug: String, name: text, image: String, color: String, colorName: text, size: String, sku: String, price: Number, qty: Number },
        sub,
      ),
    ],
    subtotal: Number,
    discount: Number,
    promoCode: { type: String, default: "" },
    shipping: Number,
    total: Number,
    status: { type: String, enum: ORDER_STATUSES, default: "pending", index: true },
    history: [new Schema({ status: String, at: Date }, sub)],
    adminNote: { type: String, default: "" },
  },
  { timestamps: true },
);
orderSchema.index({ createdAt: -1 });

const promoSchema = new Schema({
  code: { type: String, unique: true, uppercase: true, trim: true, required: true },
  type: { type: String, enum: ["percent", "fixed", "shipping"], required: true },
  value: { type: Number, default: 0 },
  minSubtotal: { type: Number, default: 0 },
  maxUses: { type: Number, default: null },
  used: { type: Number, default: 0 },
  expiresAt: { type: Date, default: null },
  active: { type: Boolean, default: true },
});

const reviewSchema = new Schema(
  {
    productId: { type: String, index: true },
    productName: text,
    orderNumber: String,
    name: String,
    rating: { type: Number, min: 1, max: 5 },
    body: String,
    fit: { type: String, enum: ["small", "true", "large"], default: "true" },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending", index: true },
  },
  { timestamps: true },
);
reviewSchema.index({ productId: 1, orderNumber: 1 }, { unique: true });

const settingsSchema = new Schema({ _id: String, data: Schema.Types.Mixed });
const adminSchema = new Schema({ email: { type: String, unique: true, lowercase: true }, passwordHash: String });
const imageSchema = new Schema({ type: String, data: Buffer }, { timestamps: true, typeKey: "$type" });
const hitSchema = new Schema({ _id: String, count: Number, expiresAt: { type: Date, expires: 0 } });

/* eslint-disable @typescript-eslint/no-explicit-any */
const model = (name: string, schema: Schema<any>): Model<any> => mongoose.models[name] ?? mongoose.model(name, schema);

export const ProductModel = model("Product", productSchema);
export const OrderModel = model("Order", orderSchema);
export const PromoModel = model("Promo", promoSchema);
export const ReviewModel = model("Review", reviewSchema);
export const SettingsModel = model("Settings", settingsSchema);
export const AdminModel = model("Admin", adminSchema);
export const ImageModel = model("Image", imageSchema);
export const HitModel = model("Hit", hitSchema);

/** Mongo document -> plain JSON the client can receive: _id becomes id, dates become ISO strings. */
export function plain<T>(doc: any): T {
  const { _id, __v, requestId, ...rest } = JSON.parse(JSON.stringify(doc));
  void __v;
  void requestId;
  return { id: String(_id), ...rest } as T;
}
