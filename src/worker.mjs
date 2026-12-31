const DOWNLOADS = {
  "/download/standard": {
    variant: "standard",
    url: "https://raw.githubusercontent.com/seanlunar/charades-page/main/downloads/malawi-charades-7.apk",
  },
  "/download/older-phones": {
    variant: "older_phones",
    url: "https://raw.githubusercontent.com/seanlunar/charades-page/main/downloads/malawi-charades-7-older-phones.apk",
  },
};

const PRIVATE_PATHS = new Set([
  "/README.md",
  "/package.json",
  "/package-lock.json",
  "/wrangler.jsonc",
]);

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function getDownloadTotals(env) {
  try {
    const { results } = await env.DB
      .prepare("SELECT variant, downloads FROM download_counts")
      .all();
    const totals = Object.fromEntries(results.map(({ variant, downloads }) => [variant, downloads]));

    return json({
      standard: totals.standard ?? 0,
      olderPhones: totals.older_phones ?? 0,
    });
  } catch (error) {
    console.error("Unable to read download totals from D1.", error);
    return json({ error: "Download totals are unavailable." }, 503);
  }
}

async function startDownload(request, env, download) {
  if (request.method !== "GET") {
    return json({ error: "Method not allowed." }, 405);
  }

  try {
    await env.DB
      .prepare(`
        INSERT INTO download_counts (variant, downloads)
        VALUES (?, 1)
        ON CONFLICT (variant) DO UPDATE SET downloads = downloads + 1
      `)
      .bind(download.variant)
      .run();
  } catch (error) {
    console.error(`Unable to record ${download.variant} download in D1.`, error);
  }

  return new Response(null, {
    status: 302,
    headers: {
      Location: download.url,
      "Cache-Control": "no-store",
    },
  });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);

    if (
      pathname.startsWith("/.") ||
      pathname.startsWith("/src/") ||
      pathname.startsWith("/tests/") ||
      pathname.startsWith("/migrations/") ||
      pathname.startsWith("/node_modules/") ||
      PRIVATE_PATHS.has(pathname)
    ) {
      return new Response(null, { status: 404 });
    }

    if (pathname === "/api/downloads") {
      if (request.method !== "GET") {
        return json({ error: "Method not allowed." }, 405);
      }
      return getDownloadTotals(env);
    }

    const download = DOWNLOADS[pathname];
    if (download) {
      return startDownload(request, env, download);
    }

    return env.ASSETS.fetch(request);
  },
};
