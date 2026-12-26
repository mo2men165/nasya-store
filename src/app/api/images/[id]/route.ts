import { isValidObjectId } from "mongoose";
import { db } from "@/lib/db";
import { ImageModel } from "@/lib/models";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isValidObjectId(id)) return new Response(null, { status: 404 });
  await db();
  const image = await ImageModel.findById(id);
  if (!image) return new Response(null, { status: 404 });
  return new Response(new Uint8Array(image.data), {
    headers: { "Content-Type": image.type, "Cache-Control": "public, max-age=31536000, immutable" },
  });
}
