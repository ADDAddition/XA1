import { describe, expect, it } from "vitest";
import { runLocalAgent } from "./agent";
import { createDefaultBots } from "./bots";
import {
  buildRdpFile,
  createDeskSession,
  isRdpRequest,
  parseDeskRequest,
} from "./rdp";

describe("rdp", () => {
  it("detects French and English create-desk prompts", () => {
    expect(isRdpRequest("crée un rdp")).toBe(true);
    expect(isRdpRequest("create an RDP for the agent")).toBe(true);
    expect(isRdpRequest("bureau distant gratuit")).toBe(true);
    expect(isRdpRequest("itinéraire Louvre")).toBe(false);
  });

  it("parses a LAN host and port", () => {
    expect(parseDeskRequest("rdp host 192.168.1.20 port 3390 user jeremy")).toEqual({
      address: "192.168.1.20",
      port: 3390,
      username: "jeremy",
    });
  });

  it("builds a standard MSTSC file", () => {
    const file = buildRdpFile({ address: "10.0.0.8", port: 3389, username: "xa1" });
    expect(file).toContain("full address:s:10.0.0.8:3389");
    expect(file).toContain("username:s:xa1");
    expect(file).toContain("redirectclipboard:i:1");
  });

  it("lets the agent create a free desk", () => {
    const result = runLocalAgent({
      text: "crée un rdp",
      bots: createDefaultBots(),
      locale: "fr",
    });
    expect(result.desk?.code).toMatch(/^[A-Z0-9]{6}$/);
    expect(result.desk?.rdp).toContain("full address:s:127.0.0.1:3389");
    expect(result.reply).toContain("pair-à-pair");
  });

  it("defaults a mesh desk to localhost", () => {
    const desk = createDeskSession({ createdBy: "agent" });
    expect(desk.address).toBe("127.0.0.1");
    expect(desk.tunnelCommand).toContain("cloudflared tunnel --url");
  });
});
