"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { Copy, Loader2, Plus, ShieldCheck, UserRoundCog, X } from "lucide-react";
import { toast } from "sonner";

type CollaboratorRole = "co_host" | "manager" | "check_in";
type Collaborator = {
    id: string;
    email: string;
    role: CollaboratorRole;
    status: string;
    invite_url?: string | null;
};

const ROLE_DESCRIPTIONS: Record<CollaboratorRole, { label: string; summary: string }> = {
    co_host: {
        label: "Co-Host (Event Admin)",
        summary:
            "Full admin access for this event: edit details, manage guests, send invites & blasts, check people in, and manage other team members.",
    },
    manager: {
        label: "Event Manager",
        summary:
            "Can edit event details, manage guests, send invitations & email blasts, and check people in (cannot manage team).",
    },
    check_in: {
        label: "Check-In Staff",
        summary: "Can only view the guest list, scan QR tickets, and check attendees in.",
    },
};

export default function EventTeamPage() {
    const params = useParams();
    const slug = params.slug as string;
    const [collaborators, setCollaborators] = useState<Collaborator[]>([]);
    const [isOwner, setIsOwner] = useState(false);
    const [email, setEmail] = useState("");
    const [role, setRole] = useState<CollaboratorRole>("manager");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [updatingId, setUpdatingId] = useState<string | null>(null);

    const load = useCallback(async () => {
        const response = await fetch(`/api/events/${slug}/collaborators`, {
            cache: "no-store",
        });
        if (response.ok) {
            const result = await response.json();
            setCollaborators(result.collaborators || []);
            setIsOwner(Boolean(result.is_owner));
        }
        setLoading(false);
    }, [slug]);

    useEffect(() => {
        load();
    }, [load]);

    async function add(event: React.FormEvent) {
        event.preventDefault();
        setSaving(true);
        const response = await fetch(`/api/events/${slug}/collaborators`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email, role }),
        });
        const result = await response.json();
        setSaving(false);
        if (!response.ok) return toast.error(result.error || "Could not add collaborator");
        if (result.email_sent) toast.success("Team member added and invited by email");
        else
            toast.warning(
                result.email_notice ||
                    "Team member added — use Copy Link to share access directly."
            );
        setEmail("");
        await load();
    }

    async function updateRole(id: string, nextRole: CollaboratorRole) {
        setUpdatingId(id);
        const response = await fetch(`/api/events/${slug}/collaborators`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ id, role: nextRole }),
        });
        const result = await response.json();
        setUpdatingId(null);
        if (!response.ok) {
            toast.error(result.error || "Could not update role");
            return;
        }
        toast.success("Role updated");
        await load();
    }

    async function copyInviteLink(url: string) {
        await navigator.clipboard.writeText(url);
        toast.success("Team invite link copied!");
    }

    async function remove(id: string) {
        const response = await fetch(`/api/events/${slug}/collaborators?id=${id}`, {
            method: "DELETE",
        });
        const result = await response.json();
        if (!response.ok) return toast.error(result.error || "Could not remove collaborator");
        toast.success("Collaborator removed");
        await load();
    }

    return (
        <div className="mx-auto max-w-3xl space-y-6">
            <div>
                <h2 className="text-2xl font-bold tracking-tight text-[#141311]">
                    Event team
                </h2>
                <p className="mt-1 text-sm text-[#524E47]">
                    Give each collaborator only the access they need for this event. They
                    cannot access your other events.
                </p>
            </div>

            <form onSubmit={add} className="radius-card rounded-[1.5rem] p-5 sm:p-6">
                <label className="text-sm font-semibold text-[#141311]">
                    Add team member by email
                </label>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-[1fr_215px_auto]">
                    <input
                        type="email"
                        required
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                        placeholder="teammate@example.com"
                        className="flex-1 rounded-xl border border-[#141311]/15 bg-[#FAF9F5] px-4 py-2.5 text-sm text-[#141311] outline-none placeholder:text-[#78736A] focus:border-[#141311] focus:bg-white"
                    />
                    <select
                        value={role}
                        onChange={(event) => setRole(event.target.value as CollaboratorRole)}
                        className="rounded-xl border border-[#141311]/15 bg-[#FAF9F5] px-3 py-2.5 text-sm font-medium text-[#141311] outline-none focus:border-[#141311] focus:bg-white"
                    >
                        {isOwner && <option value="co_host">Co-Host (Event Admin)</option>}
                        <option value="manager">Event Manager</option>
                        <option value="check_in">Check-In Staff</option>
                    </select>
                    <button
                        disabled={saving}
                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#141311] px-5 py-2.5 text-sm font-semibold text-[#FAF9F5] transition hover:bg-[#2A2825] disabled:opacity-50"
                    >
                        {saving ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                            <Plus className="h-4 w-4" />
                        )}{" "}
                        Add
                    </button>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#524E47]">
                    <strong className="text-[#141311]">
                        {ROLE_DESCRIPTIONS[role].label}:
                    </strong>{" "}
                    {ROLE_DESCRIPTIONS[role].summary} Access activates as soon as they sign in
                    with this email or open their invite link.
                </p>
            </form>

            <div className="radius-card overflow-hidden rounded-[1.5rem]">
                <div className="flex items-center justify-between border-b border-[#141311]/[0.07] px-5 py-4">
                    <div className="flex items-center gap-2">
                        <UserRoundCog className="h-4 w-4 text-[#524E47]" />
                        <h3 className="font-semibold text-[#141311]">Team members</h3>
                    </div>
                    <span className="rounded-full bg-[#F3F0E8] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[#524E47]">
                        {collaborators.length} assigned
                    </span>
                </div>
                {loading ? (
                    <div className="p-8">
                        <Loader2 className="mx-auto h-5 w-5 animate-spin text-[#524E47]" />
                    </div>
                ) : collaborators.length ? (
                    <div className="divide-y divide-[#141311]/[0.07]">
                        {collaborators.map((collaborator) => {
                            const canEditThisRow =
                                isOwner || collaborator.role !== "co_host";
                            return (
                                <div
                                    key={collaborator.id}
                                    className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2">
                                            <span className="truncate text-sm font-semibold text-[#141311]">
                                                {collaborator.email}
                                            </span>
                                            {collaborator.role === "co_host" && (
                                                <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF5EE] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#246344]">
                                                    <ShieldCheck className="h-3 w-3" /> Co-Host
                                                </span>
                                            )}
                                        </div>
                                        <p className="mt-0.5 text-xs text-[#524E47]">
                                            {ROLE_DESCRIPTIONS[collaborator.role]?.label ||
                                                "Event Manager"}
                                        </p>
                                    </div>
                                    <div className="flex shrink-0 items-center gap-2">
                                        {canEditThisRow && (
                                            <select
                                                value={collaborator.role}
                                                disabled={updatingId === collaborator.id}
                                                onChange={(e) =>
                                                    updateRole(
                                                        collaborator.id,
                                                        e.target.value as CollaboratorRole
                                                    )
                                                }
                                                className="rounded-full border border-[#141311]/15 bg-[#FAF9F5] px-3 py-1.5 text-xs font-semibold text-[#141311] outline-none"
                                            >
                                                {isOwner && (
                                                    <option value="co_host">
                                                        Co-Host (Event Admin)
                                                    </option>
                                                )}
                                                <option value="manager">Event Manager</option>
                                                <option value="check_in">Check-In Staff</option>
                                            </select>
                                        )}
                                        {collaborator.invite_url && (
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    copyInviteLink(collaborator.invite_url!)
                                                }
                                                className="inline-flex items-center gap-1 rounded-full border border-[#141311]/12 bg-white px-3 py-1.5 text-xs font-semibold text-[#141311] transition hover:bg-[#F3F0E8]"
                                                title="Copy invite link to share directly"
                                            >
                                                <Copy className="h-3 w-3" /> Copy link
                                            </button>
                                        )}
                                        {canEditThisRow && (
                                            <button
                                                type="button"
                                                onClick={() => remove(collaborator.id)}
                                                className="rounded-full p-2 text-[#524E47] transition-colors hover:bg-[#FDF0EB] hover:text-[#B84423]"
                                                title="Remove team member"
                                            >
                                                <X className="h-4 w-4" />
                                            </button>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="p-8 text-center text-sm text-[#524E47]">
                        No team members yet. Add a Co-Host, Event Manager, or Check-In Staff
                        above.
                    </div>
                )}
            </div>
        </div>
    );
}
