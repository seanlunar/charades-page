import assert from "node:assert/strict";
import test from "node:test";
import worker from "../src/worker.mjs";

function createEnv() {
  const totals = { standard: 0, older_phones: 0 };

  return {
    totals,
    DB: {
      prepare(query) {
        if (query.includes("SELECT")) {
          return {
            all: async () => ({
              results: Object.entries(totals).map(([variant, downloads]) => ({ variant, downloads })),
            }),
          };
        }

        return {
          bind(variant) {
            return {
              run: async () => {
                totals[variant] += 1;
              },
            };
          },
        };
      },
    },
    ASSETS: {
      fetch: async (request) => new Response(new URL(request.url).pathname),
    },
  };
}

test("GET /api/downloads returns separate totals without caching", async () => {
  const env = createEnv();
  env.totals.older_phones = 3;

  const response = await worker.fetch(new Request("https://example.test/api/downloads"), env);

  assert.equal(response.status, 200);
  assert.equal(response.headers.get("Cache-Control"), "no-store");
  assert.deepEqual(await response.json(), { standard: 0, olderPhones: 3 });
});

test("GET /download/standard increments its total and redirects to the APK", async () => {
  const env = createEnv();

  const response = await worker.fetch(new Request("https://example.test/download/standard"), env);

  assert.equal(response.status, 302);
  assert.equal(response.headers.get("Location"), "https://raw.githubusercontent.com/seanlunar/charades-page/main/downloads/malawi-charades-7.apk");
  assert.equal(env.totals.standard, 1);
  assert.equal(env.totals.older_phones, 0);
});

test("GET /download/older-phones increments only the older-phone total", async () => {
  const env = createEnv();

  const response = await worker.fetch(new Request("https://example.test/download/older-phones"), env);

  assert.equal(response.status, 302);
  assert.equal(response.headers.get("Location"), "https://raw.githubusercontent.com/seanlunar/charades-page/main/downloads/malawi-charades-7-older-phones.apk");
  assert.equal(env.totals.older_phones, 1);
  assert.equal(env.totals.standard, 0);
});

test("unknown paths are served from static assets", async () => {
  const env = createEnv();

  const response = await worker.fetch(new Request("https://example.test/"), env);

  assert.equal(response.status, 200);
  assert.equal(await response.text(), "/");
});

test("internal files are not exposed as static assets", async () => {
  const env = createEnv();

  for (const path of ["/.git/HEAD", "/.wrangler/state", "/wrangler.jsonc", "/src/worker.mjs"]) {
    const response = await worker.fetch(new Request(`https://example.test${path}`), env);
    assert.equal(response.status, 404, path);
  }
});

test("non-GET download requests do not increment totals", async () => {
  const env = createEnv();

  const response = await worker.fetch(new Request("https://example.test/download/standard", { method: "POST" }), env);

  assert.equal(response.status, 405);
  assert.equal(env.totals.standard, 0);
});
