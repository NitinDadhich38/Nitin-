// Run against the compiled app in a private loopback server. No provider writes.
const assert = require("node:assert/strict");
const http = require("node:http");
const next = require("next");
const app = next({ dev: false, hostname: "127.0.0.1" });
async function main() {
  await app.prepare();
  const server = http.createServer(app.getRequestHandler());
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  const origin = "http://127.0.0.1:" + server.address().port;
  async function check(path, expected = 200, options = {}) {
    const res = await fetch(origin + path, { redirect: "manual", ...options });
    assert.equal(res.status, expected, path + " returned " + res.status);
    console.log(res.status, path);
    return res;
  }
  try {
    const canonical = "https://www.pranglobal.com";
    const sitemap = await (await check("/sitemap.xml")).text();
    assert(!/localhost|membership\/account|\/admin\//.test(sitemap));
    assert((await (await check("/robots.txt")).text()).includes(canonical + "/sitemap.xml"));
    for (const path of ["/", "/membership", "/membership/request", "/membership/method", "/about", "/contact", "/marketplace"]) {
      const res = await check(path);
      assert.equal(res.headers.get("x-frame-options"), "DENY");
      const html = await res.text();
      assert(html.includes('rel="canonical" href="' + canonical + (path === "/" ? "" : path) + '"'), path + " canonical");
      assert(html.includes("/pran.png"));
      assert(sitemap.includes(canonical + path));
      const titles = {
        "/": "PRAN | Own Your Impact",
        "/membership": "Personal Carbon Membership in India | PRAN",
        "/marketplace": "Carbon Credits Marketplace | PRAN",
      };
      if (titles[path]) {
        assert(html.includes("<title>" + titles[path] + "</title>"), path + " title");
        assert(html.includes('property="og:title" content="' + titles[path] + '"'));
        assert(html.includes('name="twitter:title" content="' + titles[path] + '"'));
        assert(html.includes('name="robots" content="index, follow"'));
        assert.equal(html.match(/<h1\b/g)?.length, 1);
        const icons = html.match(/<link rel="icon"[^>]+>/g);
        assert.equal(icons?.length, 1);
        assert(icons[0].includes('href="/pran.png"'));
      }
      if (path === "/") {
        const schemas = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(m => JSON.parse(m[1]));
        assert(schemas.some(s => s["@type"] === "WebSite" && s.name === "PRAN" && s.url === canonical + "/"));
        assert(html.includes("Explore Carbon Membership"));
      }
      if (path === "/marketplace") assert(html.includes("Explore PRAN Carbon Membership"));
      if (path === "/membership") {
        assert(html.includes('href="/membership/request"'));
        assert(html.includes('href="/membership/method"'));
      }
    }
    await check("/favicon.ico");
    await check("/pran.png");
    await check("/membership/sign-in");
    await check("/membership/account/intake", 307);
    const login = await check("/admin/sign-in");
    assert((await login.text()).includes('href="/pran-admin.webmanifest"'));
    const manifest = await (await check("/pran-admin.webmanifest")).json();
    assert.equal(manifest.start_url, "/admin/operations");
    assert.equal(manifest.display, "standalone");
    for(const icon of manifest.icons) {
      const png=Buffer.from(await (await check(icon.src)).arrayBuffer());
      assert.equal(icon.sizes,png.readUInt32BE(16)+"x"+png.readUInt32BE(20));
    }
    await check("/admin/requests", 307);
    for(const path of ["/membership/account/profile","/membership/account/community","/membership/account/reports","/admin/operations"])await check(path,307);
    await check("/api/membership/report",401);
    await check("/api/membership/certificate",401);
    await check("/api/admin/operations",401);
    const post = { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" };
    for(const action of ["member","request","approve","ledger/review","ledger/publish"])await check("/api/admin/"+action,401,post);
    for(const path of ["/api/admin/operations","/api/admin/payment","/api/membership/community"])await check(path,401,post);
    await check("/api/membership/intake", 401, post);
    await check("/api/membership-request", 400, post);
    await check("/api/membership-intake", 410, post);
    await check("/api/membership-request", 403, { ...post, headers: { ...post.headers, Origin: "https://example.invalid" } });
  } finally {
    server.close();
    await app.close();
  }
}
main().then(() => process.exit(0), e => { console.error(e); process.exit(1); });
