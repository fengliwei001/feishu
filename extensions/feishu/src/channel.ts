import {
  type ChannelPlugin,
  getChatChannelMeta,
  setAccountEnabledInConfigSection,
} from "clawdbot/plugin-sdk";
import { FeishuConfigSchema } from "./config-schema.js";
import { getFeishuRuntime } from "./runtime.js";

const meta = getChatChannelMeta("feishu");

export const feishuPlugin: ChannelPlugin<any> = {
  id: "feishu",
  meta,
  capabilities: {
    chatTypes: ["direct", "group"],
    reactions: true,
    threads: true,
    media: true,
    nativeCommands: true,
  },
  configSchema: {
    schema: FeishuConfigSchema as any,
  },
  config: {
    listAccountIds: () => ["default"],
    resolveAccount: (cfg) => ({
      id: "default",
      config: (cfg.channels as any)?.feishu?.accounts?.default ?? {},
    }),
    defaultAccountId: () => "default",
    setAccountEnabled: ({ cfg, accountId, enabled }) =>
      setAccountEnabledInConfigSection({
        cfg,
        sectionKey: "feishu",
        accountId,
        enabled,
        allowTopLevel: true,
      }),
  },
  outbound: {
    deliveryMode: "direct",
    sendText: async (ctx) => {
      const runtime = getFeishuRuntime();
      // Resolve account config
      const account = feishuPlugin.config.resolveAccount(ctx.cfg, ctx.accountId);
      const { appId, appSecret } = account.config;
      
      if (!appId || !appSecret) {
        return { ok: false, error: new Error("Feishu credentials (appId/appSecret) not configured") };
      }

      try {
        const result = await runtime.sendMessage({
          appId,
          appSecret,
          receiveId: ctx.to,
          text: ctx.text,
        });
        return { ok: true, id: result.message_id };
      } catch (err: any) {
        return { ok: false, error: err };
      }
    },
  },
};
