import { describe, expect, it } from "vitest";
import { detectLocaleFromText, resolveIosIntent, resolveIosIntents } from "./ios-intents";
import { routeBot } from "./bots";
import { runLocalAgent } from "./agent";
import { createDefaultBots } from "./bots";

describe("resolveIosIntent", () => {
  it("opens Apple Maps for a French route", () => {
    const intent = resolveIosIntent("itinéraire Louvre");
    expect(intent?.app).toBe("Maps");
    expect(intent?.url).toContain("maps.apple.com");
    expect(intent?.url).toContain("Louvre");
  });

  it("opens Messages with a draft", () => {
    const intent = resolveIosIntent("sms je suis là");
    expect(intent?.app).toBe("Messages");
    expect(intent?.url.startsWith("sms:")).toBe(true);
    expect(decodeURIComponent(intent?.url ?? "")).toContain("je suis");
  });

  it("opens tel for a call", () => {
    const intent = resolveIosIntent("appelle +15145551212");
    expect(intent?.url).toBe("tel:+15145551212");
  });

  it("opens Mail when an address is present", () => {
    const intent = resolveIosIntent("open mail support@xa1.ai");
    expect(intent?.url).toBe("mailto:support@xa1.ai");
  });

  it("returns null for a generic chat prompt", () => {
    expect(resolveIosIntent("what is the capital of France")).toBeNull();
  });

  it("chains Maps then SMS", () => {
    const intents = resolveIosIntents("itinéraire Louvre, sms je suis en route");
    expect(intents.map((item) => item.app)).toEqual(["Maps", "Messages"]);
  });

  it("runs the XA1 shortcut", () => {
    const intent = resolveIosIntent("lance le raccourci XA1 baisse la luminosité");
    expect(intent?.app).toBe("Shortcuts");
    expect(intent?.url).toContain("shortcuts://run-shortcut");
    expect(intent?.url).toContain("XA1");
  });
});

describe("detectLocaleFromText", () => {
  it("detects French", () => {
    expect(detectLocaleFromText("ouvre Plans et envoie un sms")).toBe("fr");
  });

  it("defaults to English", () => {
    expect(detectLocaleFromText("open notes and draft a plan")).toBe("en");
  });
});

describe("routeBot", () => {
  it("routes messaging to comms", () => {
    expect(routeBot("send an email to Dana")).toBe("comms");
  });

  it("routes iPhone actions to iphone", () => {
    expect(routeBot("open Notes")).toBe("iphone");
  });

  it("routes research queries", () => {
    expect(routeBot("search latest iOS agent news")).toBe("research");
  });

  it("falls back to chef", () => {
    expect(routeBot("hello there")).toBe("chef");
  });
});

describe("runLocalAgent", () => {
  const bots = createDefaultBots();

  it("returns an iPhone open action", () => {
    const result = runLocalAgent({
      text: "itinéraire Musée d'Orsay",
      bots,
      locale: "fr",
    });
    expect(result.openUrl).toContain("maps.apple.com");
    expect(result.botId).toBe("iphone");
  });

  it("comms opens Mail instead of waiting for a tap", () => {
    const result = runLocalAgent({
      text: "email Dana the launch recap",
      bots,
      activeBotId: "comms",
      locale: "en",
    });
    expect(result.autoOpen).toBe(true);
    expect(result.openUrl?.startsWith("mailto:")).toBe(true);
    expect(result.job?.status).toBe("working");
    expect(result.botId).toBe("comms");
  });

  it("creates a sheet from chat", () => {
    const result = runLocalAgent({
      text: "crée un tableau ventes",
      bots,
      locale: "fr",
    });
    expect(result.sheet?.cols[0]).toBe("Compte");
    expect(result.tools?.some((tool) => tool.kind === "edit_table")).toBe(true);
  });

  it("delegates research to real AI instead of hijacking to google.com", () => {
    const result = runLocalAgent({
      text: "search sources on iPhone Shortcuts automation",
      bots,
      activeBotId: "chef",
      locale: "en",
    });
    expect(result.delegatedTo).toBe("research");
    expect(result.needsAi).toBe(true);
    expect(result.autoOpen).toBeUndefined();
  });

  it("routes free-form questions to real AI without launching shortcuts", () => {
    const result = runLocalAgent({
      text: "Explique-moi la photosynthèse en deux phrases",
      bots,
      locale: "fr",
    });
    expect(result.needsAi).toBe(true);
    expect(result.openUrl).toBeUndefined();
    expect(result.autoOpen).toBeUndefined();
  });

  it("routes attached photos to Vision AI instead of image generation", () => {
    const result = runLocalAgent({
      text: "Photo jointe.",
      bots,
      locale: "fr",
      media: { kind: "image", url: "data:image/jpeg;base64,/9j/4AAQ" },
    });
    expect(result.needsAi).toBe(true);
    expect(result.media).toBeUndefined();
  });

  it("chat leads with the team and opens Maps", () => {
    const result = runLocalAgent({
      text: "itinéraire Louvre",
      bots,
      locale: "fr",
    });
    expect(result.delegatedTo).toBe("iphone");
    expect(result.autoOpen).toBe(true);
    expect(result.reply).toContain("Chef mène");
  });
});
