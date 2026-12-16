import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// Build Break: persist gift-box configurations and greeting messages in Convex.
// configurations stores each generated order configuration;
// messages stores greeting-wall entries optionally linked to a configuration.
export default defineSchema({
  configurations: defineTable({
    scene: v.string(),
    items: v.array(
      v.object({
        name: v.string(),
        count: v.number(),
        unitPrice: v.number(),
      }),
    ),
    recipient: v.string(),
    greeting: v.string(),
    total: v.number(),
    createdAt: v.number(),
  }).index("by_created_at", ["createdAt"]),

  messages: defineTable({
    configurationId: v.optional(v.id("configurations")),
    author: v.string(),
    body: v.string(),
    createdAt: v.number(),
  })
    .index("by_configuration", ["configurationId"])
    .index("by_created_at", ["createdAt"]),
});
