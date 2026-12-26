import type { Metadata } from "next";
import { SettingsForm } from "@/components/admin/settings-form";
import { PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Settings" };
export default async function SettingsPage() { await requireAdmin(); return <><PageHead title="Settings" /><SettingsForm settings={await getSettings()} /></>; }
