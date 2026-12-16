import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

// Build Break: four Convex functions for the gift-box configurator.
// saveConfiguration / listConfigurations handle order configurations;
// addMessage / listMessages handle the greeting-message wall.

const itemValidator = v.object({
  name: v.string(),
  count: v.number(),
  unitPrice: v.number(),
});

function clampLimit(limit: number | undefined, fallback: number): number {
  if (limit === undefined || Number.isNaN(limit)) return fallback;
  return Math.min(50, Math.max(1, Math.floor(limit)));
}

function clean(value: string, maxLength: number): string {
  return value.trim().slice(0, maxLength);
}

export const saveConfiguration = mutation({
  args: {
    scene: v.string(),
    items: v.array(itemValidator),
    recipient: v.string(),
    greeting: v.string(),
    total: v.number(),
  },
  returns: v.id("configurations"),
  handler: async (ctx, args) => {
    const items = args.items
      .filter((item) => item.count > 0)
      .map((item) => ({
        name: clean(item.name, 80),
        count: Math.floor(item.count),
        unitPrice: Math.max(0, item.unitPrice),
      }));
    if (items.length === 0) {
      throw new Error("At least one gift-box item is required.");
    }
    if (!Number.isFinite(args.total) || args.total < 0) {
      throw new Error("Total must be a non-negative number.");
    }
    return await ctx.db.insert("configurations", {
      scene: clean(args.scene, 80),
      items,
      recipient: clean(args.recipient, 80),
      greeting: clean(args.greeting, 500),
      total: args.total,
      createdAt: Date.now(),
    });
  },
});

export const listConfigurations = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("configurations")
      .withIndex("by_created_at")
      .order("desc")
      .take(clampLimit(args.limit, 20));
  },
});

export const addMessage = mutation({
  args: {
    configurationId: v.optional(v.id("configurations")),
    author: v.string(),
    body: v.string(),
  },
  returns: v.id("messages"),
  handler: async (ctx, args) => {
    const body = clean(args.body, 500);
    if (!body) {
      throw new Error("Message body must not be empty.");
    }
    if (args.configurationId) {
      const configuration = await ctx.db.get(args.configurationId);
      if (!configuration) {
        throw new Error("Configuration not found.");
      }
    }
    return await ctx.db.insert("messages", {
      ...(args.configurationId
        ? { configurationId: args.configurationId }
        : {}),
      author: clean(args.author, 80) || "Anonymous",
      body,
      createdAt: Date.now(),
    });
  },
});

export const listMessages = query({
  args: {
    configurationId: v.optional(v.id("configurations")),
    limit: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const limit = clampLimit(args.limit, 50);
    const configurationId = args.configurationId;
    const messages = configurationId
      ? await ctx.db
          .query("messages")
          .withIndex("by_configuration", (q) =>
            q.eq("configurationId", configurationId),
          )
          .order("desc")
          .take(limit)
      : await ctx.db
          .query("messages")
          .withIndex("by_created_at")
          .order("desc")
          .take(limit);
    return messages.reverse();
  },
});
