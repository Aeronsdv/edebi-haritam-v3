export interface DMUser {
  id: string;
  name: string | null;
  image: string | null;
  verified?: boolean;
  bio?: string | null;
  isFollowing?: boolean;
  isFollower?: boolean;
}

export interface DirectMessageItem {
  id: string;
  conversationId: string;
  content: string;
  mediaUrl?: string | null;
  mediaType?: "IMAGE" | "GIF" | "STICKER" | "FILE" | null;
  fileName?: string | null;
  fileSize?: number | null;
  fileExt?: string | null;
  isSeen: boolean;
  isDeleted?: boolean;
  deletedFor?: string | null;
  seenAt?: string | null;
  createdAt: string;
  sender: DMUser;
  replyTo?: {
    id: string;
    content: string;
    mediaUrl?: string | null;
    mediaType?: string | null;
    isDeleted?: boolean;
    sender: {
      id: string;
      name: string | null;
    };
  } | null;
}

export interface DMConversation {
  id: string;
  status: "ACCEPTED" | "PENDING" | "REJECTED";
  isGroup: boolean;
  title?: string | null;
  lastMessageAt: string;
  createdAt: string;
  hasAccepted: boolean;
  isRequest: boolean;
  otherUser: DMUser;
  lastMessage?: {
    id: string;
    content: string;
    createdAt: string;
    senderId: string;
    isSeen: boolean;
    mediaType?: string | null;
    fileName?: string | null;
  } | null;
  unreadCount: number;
}
