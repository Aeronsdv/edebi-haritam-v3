"use client";

import { ActivityAction, ActivityEntityType } from "@prisma/client";
import {
  activityActionLabels,
  activityActionColors,
  getTimeAgo,
} from "@/lib/activity-logger";
import {
  UserPen,
  BookMarked,
  FolderPlus,
  FolderPen,
  MapPinPlus,
  Send,
  UserPlus,
  UserMinus,
  BookPlus,
  BookX,
  FolderX,
  Route,
  MapPinX,
  MapPin,
  BadgePlus,
  BadgeCheck,
  BadgeX,
  Newspaper,
  FileX,
  Bell,
  BellRing,
  BellOff,
  Shield,
} from "lucide-react";

// Icon mapping
const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  UserPen,
  BookMarked,
  FolderPlus,
  FolderPen,
  MapPinPlus,
  Send,
  UserPlus,
  UserMinus,
  BookPlus,
  BookX,
  FolderX,
  Route,
  MapPinX,
  MapPin,
  BadgePlus,
  BadgeCheck,
  BadgeX,
  Newspaper,
  NewspaperIcon: Newspaper,
  FileX,
  Bell,
  BellRing,
  BellOff,
};

// Activity icon mapping
const activityIcons: Partial<Record<ActivityAction, React.ComponentType<{ className?: string }>>> = {
  USER_ARTIST_EDIT: UserPen,
  USER_BOOK_EDIT: BookMarked,
  USER_COLLECTION_ADD: FolderPlus,
  USER_COLLECTION_EDIT: FolderPen,
  USER_COLLECTION_DELETE: FolderX,
  USER_ROUTE_ADD: MapPinPlus,
  USER_CONTACT_SEND: Send,
  ADMIN_ARTIST_ADD: UserPlus,
  ADMIN_ARTIST_EDIT: UserPen,
  ADMIN_ARTIST_DELETE: UserMinus,
  ADMIN_BOOK_ADD: BookPlus,
  ADMIN_BOOK_EDIT: BookMarked,
  ADMIN_BOOK_DELETE: BookX,
  ADMIN_COLLECTION_EDIT: FolderPen,
  ADMIN_COLLECTION_DELETE: FolderX,
  ADMIN_ROUTE_EDIT: Route,
  ADMIN_ROUTE_DELETE: MapPinX,
  ADMIN_MARKER_ADD: MapPinPlus,
  ADMIN_MARKER_EDIT: MapPin,
  ADMIN_MARKER_DELETE: MapPinX,
  ADMIN_BADGE_ADD: BadgePlus,
  ADMIN_BADGE_EDIT: BadgeCheck,
  ADMIN_BADGE_DELETE: BadgeX,
  ADMIN_NEWS_ADD: Newspaper,
  ADMIN_NEWS_EDIT: Newspaper,
  ADMIN_NEWS_DELETE: FileX,
  ADMIN_UPDATE_ADD: Bell,
  ADMIN_UPDATE_EDIT: BellRing,
  ADMIN_UPDATE_DELETE: BellOff,
  ADMIN_ARTIST_EDIT_APPROVE: UserPen,
  ADMIN_ARTIST_EDIT_REJECT: UserMinus,
  ADMIN_BOOK_EDIT_APPROVE: BookMarked,
  ADMIN_BOOK_EDIT_REJECT: BookX,
};

interface ActivityUser {
  id: string;
  name: string | null;
  email: string | null;
  image: string | null;
  isAdmin: boolean;
}

interface Activity {
  id: string;
  userId: string;
  action: ActivityAction;
  entityType: ActivityEntityType;
  entityId: string | null;
  entityName: string | null;
  isAdmin: boolean;
  metadata: unknown;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date | string;
  user: ActivityUser;
}

interface ActivityListProps {
  activities: Activity[];
  showEmpty?: boolean;
  emptyMessage?: string;
}

export default function ActivityList({
  activities,
  showEmpty = true,
  emptyMessage = "Henüz aktivite bulunmuyor",
}: ActivityListProps) {
  if (activities.length === 0 && showEmpty) {
    return (
      <div className="text-center py-8">
        <Bell className="w-12 h-12 dark:text-neutral-500 text-neutral-400 mx-auto mb-3" />
        <p className="dark:text-neutral-400 text-neutral-500">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {activities.map((activity) => {
        const IconComponent = activityIcons[activity.action] || Bell;
        const colors = activityActionColors[activity.action] || {
          bg: "bg-neutral-500/20",
          text: "text-neutral-400",
          icon: "text-neutral-400",
        };
        const label = activityActionLabels[activity.action] || activity.action;
        const createdAt = typeof activity.createdAt === "string" 
          ? new Date(activity.createdAt) 
          : activity.createdAt;

        return (
          <div
            key={activity.id}
            className={`relative flex items-start gap-4 p-4 rounded-xl transition-all ${
              activity.isAdmin
                ? "dark:bg-gradient-to-r dark:from-violet-500/10 dark:via-purple-500/5 dark:to-transparent bg-gradient-to-r from-violet-100 via-purple-50 to-transparent border-2 dark:border-violet-500/20 border-violet-200"
                : "dark:bg-white/5 bg-black/5"
            }`}
          >

            {/* User Avatar */}
            <div className="flex-shrink-0">
              {activity.user.image ? (
                <img
                  src={activity.user.image}
                  alt={activity.user.name || "Kullanıcı"}
                  className="w-10 h-10 rounded-full object-cover ring-1 ring-offset-2 dark:ring-offset-neutral-900 ring-offset-white dark:ring-white/10 ring-black/10"
                />
              ) : (
                <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                  activity.isAdmin 
                    ? "dark:bg-violet-500/20 bg-violet-200" 
                    : "dark:bg-blue-500/20 bg-blue-200"
                }`}>
                  <span className={`font-medium ${
                    activity.isAdmin 
                      ? "dark:text-violet-400 text-violet-700" 
                      : "dark:text-blue-400 text-blue-700"
                  }`}>
                    {activity.user.name?.charAt(0) || "U"}
                  </span>
                </div>
              )}
            </div>

            {/* Activity Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-medium dark:text-white text-neutral-900">
                  {activity.user.name || "İsimsiz Kullanıcı"}
                </span>
                <span className="dark:text-neutral-400 text-neutral-500">{label}</span>
                {activity.entityName && (
                  <span className="font-medium dark:text-white text-neutral-900 truncate max-w-[200px]">
                    "{activity.entityName}"
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1">
                <div className={`w-5 h-5 rounded flex items-center justify-center ${colors.bg}`}>
                  <IconComponent className={`w-3 h-3 ${colors.icon}`} />
                </div>
                <span className="text-xs dark:text-neutral-500 text-neutral-400">
                  {getTimeAgo(createdAt)}
                </span>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
