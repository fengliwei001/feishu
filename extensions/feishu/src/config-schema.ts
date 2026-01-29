import { Type } from "@sinclair/typebox";

export const FeishuAccountSchema = Type.Object({
  appId: Type.String({ title: "App ID", description: "Feishu App ID" }),
  appSecret: Type.String({ title: "App Secret", description: "Feishu App Secret" }),
  verificationToken: Type.Optional(Type.String({ title: "Verification Token", description: "Event Verification Token" })),
  encryptKey: Type.Optional(Type.String({ title: "Encrypt Key", description: "Event Encrypt Key" })),
});

export const FeishuConfigSchema = Type.Object({
  enabled: Type.Optional(Type.Boolean()),
  accounts: Type.Record(Type.String(), FeishuAccountSchema),
});
