import { createActor } from "@/backend";
import { useActor } from "@caffeineai/core-infrastructure";
import { Principal } from "@icp-sdk/core/principal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

function unwrap<T>(result: any, fallback: T): T {
  if (Array.isArray(result)) return result as T;
  if (result && typeof result === "object" && "ok" in result)
    return result.ok as T;
  if (result == null) return fallback;
  return result as T;
}

export function useChannels() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery({
    queryKey: ["channels"],
    queryFn: async () => {
      if (!actor) return [];
      const result = await (actor as any).get_user_channels();
      return unwrap<any[]>(result, []);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useDMs() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery({
    queryKey: ["dms"],
    queryFn: async () => {
      if (!actor) return [];
      const result = await (actor as any).get_user_dms();
      return unwrap<any[]>(result, []);
    },
    enabled: !!actor && !isFetching,
  });
}

// Channels and DMs use different backend queries (get_messages vs
// get_dm_messages), so this hook takes a "kind" and routes accordingly.
// Both share the same queryKey shape so invalidation works uniformly.
export function useMessages(threadId: string | null, kind: "channel" | "dm") {
  const { actor, isFetching } = useActor(createActor);
  return useQuery({
    queryKey: ["messages", kind, threadId],
    queryFn: async () => {
      if (!actor || !threadId) return [];
      const result =
        kind === "channel"
          ? await (actor as any).get_messages(threadId)
          : await (actor as any).get_dm_messages(threadId);
      return unwrap<any[]>(result, []);
    },
    enabled: !!actor && !isFetching && !!threadId,
  });
}

export function useSendMessage() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      channelId,
      dmId,
      content,
    }: {
      channelId?: string;
      dmId?: string;
      content: string;
    }) => {
      if (!actor) throw new Error("Actor not available");
      if (channelId) {
        const result = await (actor as any).send_message(channelId, content);
        if (result && "err" in result) throw new Error(result.err);
        return result.ok;
      }
      if (dmId) {
        const result = await (actor as any).send_dm_message(dmId, content);
        if (result && "err" in result) throw new Error(result.err);
        return result.ok;
      }
      throw new Error("No channel or DM specified");
    },
    onSuccess: (_data, vars) => {
      const kind = vars.channelId ? "channel" : "dm";
      const id = vars.channelId ?? vars.dmId;
      queryClient.invalidateQueries({ queryKey: ["messages", kind, id] });
    },
  });
}

export function useEditMessage() {
  const { actor } = useActor(createActor);
  return useMutation({
    mutationFn: async ({
      messageId,
      content,
    }: { messageId: string; content: string }) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).edit_message(messageId, content);
      if (result && "err" in result) throw new Error(result.err);
      return result.ok;
    },
  });
}

export function useDeleteMessage() {
  const { actor } = useActor(createActor);
  return useMutation({
    mutationFn: async (messageId: string) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).delete_message(messageId);
      if (result && "err" in result) throw new Error(result.err);
      return result.ok;
    },
  });
}

export function useReactToMessage() {
  const { actor } = useActor(createActor);
  return useMutation({
    mutationFn: async ({
      messageId,
      emoji,
    }: { messageId: string; emoji: string }) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).add_reaction(messageId, emoji);
      if (result && "err" in result) throw new Error(result.err);
      return result.ok;
    },
  });
}

export function useRemoveReaction() {
  const { actor } = useActor(createActor);
  return useMutation({
    mutationFn: async ({
      messageId,
      emoji,
    }: { messageId: string; emoji: string }) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).remove_reaction(messageId, emoji);
      if (result && "err" in result) throw new Error(result.err);
      return result.ok;
    },
  });
}

export function useCreateChannel() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      name,
      description,
      isPublic,
    }: {
      name: string;
      description: string;
      isPublic: boolean;
    }) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).create_channel(
        name,
        description,
        isPublic,
      );
      if (result && "err" in result) throw new Error(result.err);
      return result.ok;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["channels"] });
    },
  });
}

// workspace.mo's create_dm expects a Principal, not a string, so we convert
// here. If "@icp-sdk/core/principal" isn't the correct import path for
// Principal in this project, adjust this one import line accordingly.
export function useCreateDM() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ principal }: { principal: string }) => {
      if (!actor) throw new Error("Actor not available");
      let principalObj: Principal;
      try {
        principalObj = Principal.fromText(principal.trim());
      } catch {
        throw new Error("That doesn't look like a valid principal ID");
      }
      const result = await (actor as any).create_dm(principalObj);
      if (result && "err" in result) throw new Error(result.err);
      return result.ok;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["dms"] });
    },
  });
}

export function useJoinChannel() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (channelId: string) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).join_channel(channelId);
      if (result && "err" in result) throw new Error(result.err);
      return result.ok;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["channels"] });
    },
  });
}

export function useLeaveChannel() {
  const { actor } = useActor(createActor);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (channelId: string) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).leave_channel(channelId);
      if (result && "err" in result) throw new Error(result.err);
      return result.ok;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["channels"] });
    },
  });
}

export function useGetChannelMembers(channelId: string | null) {
  const { actor, isFetching } = useActor(createActor);
  return useQuery({
    queryKey: ["channelMembers", channelId],
    queryFn: async () => {
      if (!actor || !channelId) return [];
      const result = await (actor as any).get_channel_members(channelId);
      return unwrap<any[]>(result, []);
    },
    enabled: !!actor && !isFetching && !!channelId,
  });
}

export function useEventsWindow() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery({
    queryKey: ["eventsWindow"],
    queryFn: async () => {
      if (!actor) return [];
      const result = await (actor as any).events_window(0, 100);
      return unwrap<any[]>(result, []);
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGenerateGuestToken() {
  const { actor } = useActor(createActor);
  return useMutation({
    mutationFn: async () => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).generate_guest_token();
      if (result && "err" in result) throw new Error(result.err);
      return result.ok as string;
    },
  });
}

export function useValidateGuestToken() {
  const { actor } = useActor(createActor);
  return useMutation({
    mutationFn: async (token: string) => {
      if (!actor) throw new Error("Actor not available");
      const result = await (actor as any).validate_guest_token(token);
      if (result && "err" in result) throw new Error(result.err);
      return result.ok;
    },
  });
}
