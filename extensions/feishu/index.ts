import type { MoltbotPluginApi } from "clawdbot/plugin-sdk";
import { emptyPluginConfigSchema } from "clawdbot/plugin-sdk";
import { feishuPlugin } from "./src/channel.js";
import { createFeishuWebhookHandler } from "./src/webhook.js";

const plugin = {
  id: "feishu",
  name: "Feishu",
  description: "Feishu (Lark) channel plugin",
  configSchema: emptyPluginConfigSchema(),
  register(api: MoltbotPluginApi) {
    api.registerChannel({ plugin: feishuPlugin });
    
    const webhookHandler = createFeishuWebhookHandler(api.runtime, api.config);
    api.registerHttpRoute({
      path: "/feishu-webhook",
      handler: webhookHandler
    });
  },
};

export default plugin;
