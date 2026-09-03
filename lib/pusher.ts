import Pusher from "pusher";
import {
  CLUB_CHAT_CHANNEL_PREFIX,
  CLUB_CHAT_MESSAGE_EVENT,
  CLUB_CHAT_MESSAGE_DELETED_EVENT,
  DM_CHAT_CHANNEL_PREFIX,
  GLOBAL_SITE_PRESENCE_CHANNEL,
  USER_DM_CHANNEL_PREFIX,
  DM_MESSAGE_CREATED_EVENT,
  DM_MESSAGE_SEEN_EVENT,
  DM_MESSAGE_DELETED_EVENT,
  DM_TYPING_EVENT,
  DM_CONVERSATION_UPDATED_EVENT,
  DM_UNREAD_COUNT_UPDATED_EVENT,
} from "@/lib/pusher-constants";

export {
  CLUB_CHAT_CHANNEL_PREFIX,
  CLUB_CHAT_MESSAGE_EVENT,
  CLUB_CHAT_MESSAGE_DELETED_EVENT,
  DM_CHAT_CHANNEL_PREFIX,
  GLOBAL_SITE_PRESENCE_CHANNEL,
  USER_DM_CHANNEL_PREFIX,
  DM_MESSAGE_CREATED_EVENT,
  DM_MESSAGE_SEEN_EVENT,
  DM_MESSAGE_DELETED_EVENT,
  DM_TYPING_EVENT,
  DM_CONVERSATION_UPDATED_EVENT,
  DM_UNREAD_COUNT_UPDATED_EVENT,
};

let pusherServer: Pusher | null = null;

function getPusherConfig() {
  const appId = process.env.PUSHER_APP_ID;
  const key = process.env.PUSHER_KEY || process.env.NEXT_PUBLIC_PUSHER_KEY;
  const secret = process.env.PUSHER_SECRET;
  const cluster = process.env.PUSHER_CLUSTER || process.env.NEXT_PUBLIC_PUSHER_CLUSTER;

  if (!appId || !key || !secret || !cluster) {
    return null;
  }

  return { appId, key, secret, cluster };
}

export function getPusherServer() {
  if (pusherServer) return pusherServer;

  const config = getPusherConfig();
  if (!config) return null;

  pusherServer = new Pusher({
    appId: config.appId,
    key: config.key,
    secret: config.secret,
    cluster: config.cluster,
    useTLS: true,
  });

  return pusherServer;
}

export function isPusherConfigured() {
  return Boolean(getPusherConfig());
}
