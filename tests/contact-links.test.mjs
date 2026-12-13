import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { normalizeYemenPhone, specialistWhatsappHref, yemenTelHref, yemenWhatsappHref } from "../app/contact-links.ts";
import { businessProfile } from "../app/business-profile.js";

test("normalizes Yemen telephone and WhatsApp links without changing their messages", () => {
  assert.equal(normalizeYemenPhone("01472266"), "9671472266");
  assert.equal(normalizeYemenPhone("+967 774-666-202"), "967774666202");
  assert.equal(normalizeYemenPhone("invalid", "967777000725"), "967777000725");
  assert.equal(yemenTelHref("01472266"), "tel:+9671472266");

  const message = "رسالة تواصل جاهزة";
  const whatsapp = new URL(yemenWhatsappHref("+967 777-000-725", message));
  assert.equal(`${whatsapp.origin}${whatsapp.pathname}`, "https://wa.me/967777000725");
  assert.equal(whatsapp.searchParams.get("text"), message);
  assert.doesNotMatch(whatsapp.pathname, /\+/);
});

test("all published product categories use the configured specialist and preserve the message", () => {
  const message = "استفسار عن HP 305A — اللون: أسود & أزرق";
  for (const category of ["printers", "papers", "inks", "laser_inks"]) {
    const url = new URL(specialistWhatsappHref(category, message));
    assert.equal(url.origin, "https://wa.me");
    assert.equal(url.pathname, "/967778989866");
    assert.equal(url.searchParams.get("text"), message);
  }
});

test("keeps customer service, maintenance, sales and specialist numbers in their existing roles", async () => {
  const [home, footer, defaults, maintenance, categoryClient, printer, ink, paper] = await Promise.all([
    readFile(new URL("../app/home-client.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/storefront-footer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/site-defaults.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/maintenance-data.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/category-products-client.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/printers/[slug]/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/inks/[slug]/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/papers/[slug]/page.tsx", import.meta.url), "utf8"),
  ]);
  const combined = [home, footer, defaults, maintenance, categoryClient, printer, ink, paper].join("\n");

  assert.doesNotMatch(combined, /about:invalid|href=""|wa\.me\/\+/);
  assert.doesNotMatch(home, /tel:\$\{settings\.salesPhone\}|tel:01472266/);
  assert.deepEqual(businessProfile.phones, {
    primary: "+967778989866",
    customerService: "+967774666202",
    sales: "+9671472266",
    consultation: "+967777000725",
  });
  assert.match(defaults, /salesPhone: businessProfile\.phones\.sales/);
  assert.match(defaults, /customerServicePhone: businessProfile\.phones\.customerService/);
  assert.match(defaults, /generalWhatsapp: businessProfile\.phones\.consultation/);
  assert.match(footer, /yemenTelHref\(businessProfile\.phones\.primary\)/);
  assert.match(footer, /salesPhoneHref = yemenTelHref\(settings\.salesPhone, defaultSiteSettings\.salesPhone\)/);
  assert.match(footer, /customerPhoneHref = yemenTelHref\(settings\.customerServicePhone, defaultSiteSettings\.customerServicePhone\)/);
  assert.match(maintenance, /الصيانة 1", phone: "967777103838"/);
  assert.match(maintenance, /الصيانة 2", phone: "967781103838"/);
  assert.match(home, /maintenanceWhatsappHref\(contact\.phone\)/);
  assert.match(home, /yemenTelHref\(contact\.phone\)/);
  assert.doesNotMatch(combined, /967778989866|wa\.me\/\d/);
  assert.match(home, /specialistWhatsappHref\(categoryId, text\)/);
  assert.match(categoryClient, /specialistWhatsappHref\(category,/);
  assert.match(printer, /specialistWhatsappHref\("printers", message\)/);
  assert.match(paper, /specialistWhatsappHref\("papers", message\)/);
  assert.match(ink, /specialistWhatsappHref\(isLaserInkCategory\(product\.category\) \? "laser_inks" : "inks", message\)/);
});

test("labels every main contact channel without changing its linked role", async () => {
  const [home, footer, maintenance] = await Promise.all([
    readFile(new URL("../app/home-client.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/storefront-footer.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/maintenance-data.ts", import.meta.url), "utf8"),
  ]);

  assert.match(footer, /href=\{customerPhoneHref\}[^>]*>خدمة العملاء: \{customerPhoneDisplay\}<\/a>/);
  assert.doesNotMatch(home, /className="nav-contact"/);
  assert.match(home, /href=\{generalWaLink\(settings\.generalWhatsapp\)\}[\s\S]*?<DrawerIcon name="headset"\/><span>استشارات ومبيعات<\/span><\/a>/);
  assert.match(footer, /href=\{generalWaLink\(settings\.generalWhatsapp\)\}[^>]*>استشارات ومبيعات: \{generalWhatsappDisplay\}<\/a>/);
  assert.match(footer, /href=\{salesPhoneHref\}>هاتف المبيعات: \{settings\.salesPhone\}<\/a>/);
  assert.match(maintenance, /label: "الصيانة 1", phone: "967777103838"/);
  assert.match(maintenance, /label: "الصيانة 2", phone: "967781103838"/);
  assert.match(home, /href=\{maintenanceWhatsappHref\(contact\.phone\)\}[^>]*aria-label=\{`واتساب \$\{contact\.label\}/);
  assert.match(home, /href=\{yemenTelHref\(contact\.phone\)\}[^>]*aria-label=\{`اتصال هاتفي بـ \$\{contact\.label\}/);
});
