import { describe, expect, it } from "vitest";
import { proofSmsBody, smsHref } from "@/lib/proofs/sms-link";

const link = "https://signoff.app/p/abc123?x=1&y=2";

describe("proof text message", () => {
  it("greets the contact by first name and signs off from the shop", () => {
    expect(proofSmsBody({ contactName: "Sam Nguyen", jobTitle: "Shopfront fascia", link, shopName: "Coastal Signs" })).toBe(
      `Hi Sam, your proof for Shopfront fascia is ready to check: ${link}\nFrom Coastal Signs`,
    );
  });

  it("says 'there' when there's no contact name", () => {
    expect(proofSmsBody({ contactName: null, jobTitle: "A-frame", link, shopName: "Coastal Signs" })).toMatch(/^Hi there, /);
    expect(proofSmsBody({ contactName: "   ", jobTitle: "A-frame", link, shopName: "Coastal Signs" })).toMatch(/^Hi there, /);
  });
});

describe("sms: link", () => {
  it("uses ?&body= with no number so iPhone and Android both fill in the text", () => {
    expect(smsHref(null, "Hi there")).toBe("sms:?&body=Hi%20there");
  });

  it("puts the customer's number in, without spaces or brackets", () => {
    expect(smsHref("0412 345 678", "Hi")).toBe("sms:0412345678?&body=Hi");
    expect(smsHref("+61 412-345-678", "Hi")).toBe("sms:+61412345678?&body=Hi");
    expect(smsHref("(07) 5555 1234", "Hi")).toBe("sms:0755551234?&body=Hi");
  });

  it("encodes the link so its & and ? don't break the message", () => {
    const href = smsHref("0412345678", `Check: ${link}\nFrom Coastal Signs`);
    expect(href).toBe(`sms:0412345678?&body=${encodeURIComponent(`Check: ${link}\nFrom Coastal Signs`)}`);
    expect(href.split("&body=")[1]).not.toMatch(/[&?\s]/);
    expect(decodeURIComponent(href.split("&body=")[1])).toBe(`Check: ${link}\nFrom Coastal Signs`);
  });

  it("ignores a phone field with no digits", () => {
    expect(smsHref("  ", "Hi")).toBe("sms:?&body=Hi");
  });
});
