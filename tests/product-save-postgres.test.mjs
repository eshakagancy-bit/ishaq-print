import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { promisify } from "node:util";

const exec = promisify(execFile);
const testUrl = process.env.PRODUCT_SAVE_TEST_DATABASE_URL;
const migrationUrl = new URL("../supabase/migrations/20261217090000_add_product_seo_fields.sql", import.meta.url);

test("the fresh setup installs the same atomic product save function and grants as the migration", async () => {
  const [migration, setup] = await Promise.all([
    readFile(migrationUrl, "utf8"),
    readFile(new URL("../supabase/setup.sql", import.meta.url), "utf8"),
  ]);
  const normalizedSetup = setup.replaceAll("\r\n", "\n");
  const block = migration.slice(migration.indexOf("create or replace function"), migration.lastIndexOf("commit;")).trim();
  assert.ok(normalizedSetup.includes(block.replaceAll("\r\n", "\n")));
  assert.match(normalizedSetup, /revoke all on function public\.save_product_with_models\(jsonb, jsonb, boolean\) from public, anon, authenticated;/);
  assert.match(normalizedSetup, /grant execute on function public\.save_product_with_models\(jsonb, jsonb, boolean\) to service_role;/);
});

test("PostgreSQL saves products, models and variants atomically and rejects unauthorized callers", {
  skip: !testUrl && "Requires psql and a disposable local product save database",
}, async (t) => {
  const url = new URL(testUrl);
  assert.ok(["127.0.0.1", "localhost", "[::1]"].includes(url.hostname));
  assert.ok(["postgres:", "postgresql:"].includes(url.protocol));
  assert.match(url.pathname, /^\/ishaq_product_save_test[a-z0-9_]*$/);
  assert.equal(url.search + url.hash, "");
  const inheritedEnv = Object.fromEntries(Object.entries(process.env).filter(([key]) => !/^PG/i.test(key)));
  const env = {
    ...inheritedEnv, PGHOST: url.hostname.replace(/[\[\]]/g, ""), PGPORT: url.port || "5432",
    PGDATABASE: url.pathname.slice(1), PGUSER: decodeURIComponent(url.username),
    PGPASSWORD: decodeURIComponent(url.password), PGCONNECT_TIMEOUT: "3", PGCLIENTENCODING: "UTF8",
  };
  async function sql(query, role = "service_role") {
    const { stdout } = await exec("psql", [
      "-XAtq", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose",
      "-c", `set role ${role}; ${query}`,
    ], { env, timeout: 10000 }).catch(({ stderr }) => {
      const state = /ERROR:\s+(\w{5}):/.exec(stderr ?? "")?.[1];
      throw new Error(state ?? "PostgreSQL test query failed");
    });
    return stdout.trim();
  }
  // Pass ASCII arguments to psql even on Windows code pages that cannot encode Arabic.
  const literal = (value) => `convert_from(decode('${Buffer.from(JSON.stringify(value)).toString("hex")}', 'hex'), 'UTF8')::jsonb`;
  const product = (id, name) => ({
    id, name, family: "", category: "laser_inks", image: "/ink.webp", type: "", size: "",
    description: "", features: [], sort_order: 8,
  });
  const models = [{ model: "Toner A", sort_order: 4, image: "/model.webp",
    variants: [{ color: "black", part_number: "A1", sort_order: 2, image: "/black.webp" }] }];
  const call = (p, m, create = false) =>
    `select public.save_product_with_models(${literal(p)}, ${literal(m)}, ${create})`;
  const snapshot = (id) => `select jsonb_build_array(to_jsonb(p), to_jsonb(m), to_jsonb(v))
    from public.products p join public.product_models m on m.product_id=p.id
    join public.product_model_variants v on v.product_model_id=m.id where p.id=${id}`;

  // The caller must provision roles and schema on an empty disposable database first.
  assert.equal(await sql("select count(*) from public.products"), "0");
  t.after(() => sql("delete from public.products where id in (101, 102, 103, 104, 201, 202, 203, 204, 301, 302, 303, 304)"));
  for (const role of ["anon", "authenticated"]) {
    await assert.rejects(sql(call(product(101, "Forbidden"), models, true), role), { message: "42501" });
  }
  assert.equal(await sql("select count(*) from public.products"), "0");

  const initial = JSON.parse(await sql(call(product(101, "Initial"), models, true)));
  const [model] = initial.product_models;
  const [variant] = model.product_model_variants;
  assert.ok(model.id && variant.id);
  assert.equal(model.product_id, 101);
  assert.equal(variant.product_model_id, model.id);
  assert.equal(initial.image, "/ink.webp");
  assert.equal(model.image, "/model.webp");
  assert.equal(variant.image, "/black.webp");
  assert.equal(model.sort_order, 4);
  assert.equal(variant.sort_order, 2);
  const updatedModels = (suffix) => [{
    ...models[0], id: model.id, model: `Toner ${suffix}`,
    variants: [{ ...models[0].variants[0], id: variant.id, part_number: suffix }],
  }];

  // Force failure after an earlier model and variant have already been changed.
  const before = await sql(snapshot(101));
  await assert.rejects(sql(call(product(101, "Rolled back"), [
    ...updatedModels("Rollback"), { model: "Broken", availability: "invalid" },
  ])), { message: "23514" });
  assert.equal(await sql(snapshot(101)), before);
  await assert.rejects(sql(call(product(102, "Rolled back insert"), [
    ...models, { model: "Broken", availability: "invalid" },
  ], true)), { message: "23514" });
  assert.equal(await sql("select count(*) from public.products where id=102"), "0");

  const both = await Promise.all(["First", "Second"].map(async (label) =>
    JSON.parse(await sql(call(product(101, label), updatedModels(label))))));
  for (const saved of both) {
    const [savedModel] = saved.product_models;
    assert.equal(savedModel.model, `Toner ${saved.name}`);
    assert.equal(savedModel.id, model.id);
    assert.equal(savedModel.product_model_variants[0].id, variant.id);
    assert.equal(savedModel.product_model_variants[0].part_number, saved.name);
  }
  const [finalProduct, finalModel, finalVariant] = JSON.parse(await sql(snapshot(101)));
  assert.equal(finalModel.model, `Toner ${finalProduct.name}`);
  assert.equal(finalVariant.part_number, finalProduct.name);

  const added = await Promise.all([103, 104].map(async (id) =>
    JSON.parse(await sql(call(product(id, `New ${id}`), models, true)))));
  assert.deepEqual(added.map((p) => p.home_display_order).sort((a, b) => a - b), [1, 2]);

  for (const [index, category] of ["ecotank", "inks", "laser_inks", "papers"].entries()) {
    await t.test(`legacy RPC create and update for ${category}`, async () => {
      const legacy = {
        ...product(201 + index, "منتج اختباري"),
        category, description: "وصف مستقل", features: ["ميزة"],
        specifications: category === "papers" ? { weightGsm: 90 } : { brand: "Fixture" },
        printer_page_content: ["ecotank", "papers"].includes(category)
          ? { detailedDescription: "محتوى محفوظ" } : null,
      };
      const created = JSON.parse(await sql(call(legacy, models, true)));
      assert.equal(created.seo_title, null);
      assert.equal(created.seo_description, null);
      const [savedModel] = created.product_models;
      const updatedModels = [{
        ...models[0], id: savedModel.id, model: "Updated model",
        variants: [{
          ...models[0].variants[0], id: savedModel.product_model_variants[0].id,
        }],
      }];
      const updated = JSON.parse(await sql(call({ ...legacy, name: "اسم محدث" }, updatedModels)));
      assert.equal(updated.name, "اسم محدث");
      for (const key of ["id", "category", "image", "description", "features", "specifications", "printer_page_content"]) {
        assert.deepEqual(updated[key], legacy[key]);
      }
      assert.equal(updated.product_models[0].model, "Updated model");
      assert.equal(updated.product_models[0].id, savedModel.id);
      assert.equal(updated.product_models[0].product_model_variants[0].id, savedModel.product_model_variants[0].id);
      const beforeFailure = await sql(snapshot(legacy.id));
      await assert.rejects(sql(call({ ...legacy, name: "Invalid update" }, [
        ...updatedModels, { model: "Invalid", availability: "invalid" },
      ])), { message: "23514" });
      assert.equal(await sql(snapshot(legacy.id)), beforeFailure);
    });
    await t.test(`SEO persistence and clearing for ${category}`, async () => {
      const legacy = { ...product(301 + index, "Synthetic SEO fixture"), category };
      const title = "عنوان الطابعة";
      const description = "وصف عربي للطباعة";
      const created = JSON.parse(await sql(call({
        ...legacy, seo_title: ` ${title} `, seo_description: description,
      }, models, true)));
      const [savedModel] = created.product_models;
      const existingModels = [{
        ...models[0], id: savedModel.id,
        variants: [{ ...models[0].variants[0], id: savedModel.product_model_variants[0].id }],
      }];
      const fields = (row) => [row.seo_title, row.seo_description];
      const save = async (patch) => fields(JSON.parse(await sql(call({ ...legacy, ...patch }, existingModels))));
      assert.deepEqual(fields(created), [title, description]);
      assert.deepEqual(await save({}), [title, description]);
      assert.deepEqual(await save({ seo_title: null }), [null, description]);
      assert.deepEqual(await save({ seo_title: title, seo_description: "" }), [title, null]);
      assert.deepEqual(await save({ seo_description: description }), [title, description]);
      await Promise.all([
        save({ seo_title: "Concurrent title" }),
        save({ seo_description: "Concurrent description" }),
      ]);
      const beforeFailure = await sql(snapshot(legacy.id));
      const [persisted] = JSON.parse(beforeFailure);
      assert.deepEqual(fields(persisted), ["Concurrent title", "Concurrent description"]);
      await assert.rejects(sql(call({ ...legacy, seo_title: "Rolled back" }, [
        ...existingModels, { model: "Invalid", availability: "invalid" },
      ])), { message: "23514" });
      assert.equal(await sql(snapshot(legacy.id)), beforeFailure);
      assert.deepEqual(await save({ seo_title: "\t\u00a0\u2003\n" }), [null, "Concurrent description"]);
    });
  }
});
