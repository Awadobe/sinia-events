"use server";

import { createClient } from "@/lib/supabase/server";
import { createClient as createAdminClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";

export async function updateProfile(formData: FormData) {
    const supabase = createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();

    if (userError || !user) {
        return { error: "Not authenticated" };
    }

    const name = (formData.get("name") as string)?.trim() || "";
    const headline = formData.get("headline") as string;
    const bio = formData.get("bio") as string;
    const skillsString = formData.get("skills") as string;
    const optIn = formData.get("opt_in_notifications") === "true";
    
    // Convert comma-separated string back to array
    const skills = skillsString 
        ? skillsString.split(",").map(s => s.trim()).filter(Boolean)
        : [];

    const { error: updateError } = await supabase
        .from("profiles")
        .upsert({
            id: user.id,
            name,
            headline,
            bio,
            skills,
            location: formData.get("location") as string,
            opt_in_notifications: optIn,
            phone: user.phone || undefined,
            updated_at: new Date().toISOString()
        });

    if (updateError) {
        console.error("Profile update error:", updateError);
        return { error: "Failed to update profile." };
    }

    // Keep the user's personal host display name & bio in sync so events show their chosen name
    if (name) {
        const admin = createAdminClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
            process.env.SUPABASE_SERVICE_ROLE_KEY || "placeholder"
        );
        const { data: membership } = await admin
            .from("host_organizers")
            .select("host_id, host:hosts!inner(type)")
            .eq("user_id", user.id)
            .eq("hosts.type", "individual")
            .limit(1)
            .maybeSingle();

        if (membership?.host_id) {
            await admin
                .from("hosts")
                .update({ name, description: bio || null })
                .eq("id", membership.host_id);
        }
    }

    revalidatePath("/profile");
    revalidatePath("/organizer");
    return { success: true };
}
