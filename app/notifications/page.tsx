"use client";

import { useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { TA_PARTNERS, IT_PARTNERS, type Notification } from "@/lib/types";
import { formatDateTime, cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowRight, BellOff, Check, X } from "lucide-react";

// "all" = aggregate across every recipient (TA + IT); otherwise the id
// of a specific TA partner OR an IT partner (both registries are flat).
type ViewerId =
  | "all"
  | (typeof TA_PARTNERS)[number]["id"]
  | (typeof IT_PARTNERS)[number]["id"];

export default function NotificationsPage() {
  const notifications = useStore((s) => s.notifications);
  const markRead = useStore((s) => s.markNotificationRead);
  const dismiss = useStore((s) => s.dismissNotification);
  const [viewer, setViewer] = useState<ViewerId>("all");
  const [showDismissed, setShowDismissed] = useState(false);

  const visible = notifications.filter((n) => {
    if (!showDismissed && n.dismissed) return false;
    if (viewer === "all") return true;
    return n.recipientId === viewer;
  });

  // Unread first, then newest-first within each group.
  const sorted = [...visible].sort((a, b) => {
    if (a.read !== b.read) return a.read ? 1 : -1;
    return b.createdAt.localeCompare(a.createdAt);
  });

  const totalForViewer = (vid: ViewerId) =>
    notifications.filter((n) => {
      if (!showDismissed && n.dismissed) return false;
      if (vid === "all") return true;
      return n.recipientId === vid;
    }).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Notifications</h1>
        <p className="mt-1 text-muted-foreground">
          In-tool notifications fire on final approval. Talent Acquisition
          partners are notified on SG&amp;A backfill final approval (sourcing
          context). IT is notified on every request type&apos;s final approval
          (provisioning context).
        </p>
      </div>

      {/* Viewer selector — no auth on the prototype, so the viewer chooses */}
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium text-muted-foreground">
          Viewing as:
        </span>
        <div className="flex flex-wrap gap-2">
          <ViewerChip
            label="All recipients"
            count={totalForViewer("all")}
            active={viewer === "all"}
            onClick={() => setViewer("all")}
          />
          {TA_PARTNERS.map((p) => (
            <ViewerChip
              key={p.id}
              label={p.name}
              count={totalForViewer(p.id as ViewerId)}
              active={viewer === p.id}
              onClick={() => setViewer(p.id as ViewerId)}
            />
          ))}
          {IT_PARTNERS.map((p) => (
            <ViewerChip
              key={p.id}
              label={p.name}
              count={totalForViewer(p.id as ViewerId)}
              active={viewer === p.id}
              onClick={() => setViewer(p.id as ViewerId)}
            />
          ))}
        </div>
        <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
          <input
            type="checkbox"
            checked={showDismissed}
            onChange={(e) => setShowDismissed(e.target.checked)}
            className="rounded border-input"
          />
          Show dismissed
        </label>
      </div>

      {sorted.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <BellOff className="h-6 w-6 text-muted-foreground" />
            </div>
            <div>
              <div className="font-medium">No notifications</div>
              <div className="text-sm text-muted-foreground">
                {viewer === "all"
                  ? "Nothing has come through yet."
                  : "Nothing for this viewer."}
              </div>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sorted.map((n) => (
            <NotificationCard
              key={n.id}
              n={n}
              onMarkRead={() => markRead(n.id)}
              onDismiss={() => dismiss(n.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ViewerChip({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-sm font-medium transition-colors",
        active
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-background text-muted-foreground hover:bg-accent",
      )}
    >
      {label}
      <Badge
        variant={active ? "outline" : "muted"}
        className={active ? "border-primary-foreground/30" : ""}
      >
        {count}
      </Badge>
    </button>
  );
}

function NotificationCard({
  n,
  onMarkRead,
  onDismiss,
}: {
  n: Notification;
  onMarkRead: () => void;
  onDismiss: () => void;
}) {
  return (
    <Card
      className={cn(
        "transition-shadow hover:shadow-md",
        !n.read && !n.dismissed && "border-primary/50 bg-primary/5",
        n.dismissed && "opacity-60",
      )}
    >
      <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            {!n.read && !n.dismissed && (
              <span
                className="inline-block h-2 w-2 rounded-full bg-primary"
                aria-label="unread"
              />
            )}
            <span className="text-xs font-mono text-muted-foreground">
              {n.requestId}
            </span>
            <Badge variant="muted">For {n.recipientName}</Badge>
            {n.dismissed && <Badge variant="muted">Dismissed</Badge>}
          </div>
          <div
            className={cn(
              "mt-1 font-medium",
              !n.read && !n.dismissed && "text-foreground",
            )}
          >
            {n.title}
          </div>
          <p className="mt-1 text-sm text-muted-foreground">{n.message}</p>
          <div className="mt-1 text-xs text-muted-foreground">
            {formatDateTime(n.createdAt)}
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
          <Link href={`/requests/detail?id=${n.requestId}`}>
            <Button variant="outline" size="sm">
              Open request <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
          {!n.read && !n.dismissed && (
            <Button variant="ghost" size="sm" onClick={onMarkRead}>
              <Check className="h-4 w-4" /> Mark read
            </Button>
          )}
          {!n.dismissed && (
            <Button variant="ghost" size="sm" onClick={onDismiss}>
              <X className="h-4 w-4" /> Dismiss
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
