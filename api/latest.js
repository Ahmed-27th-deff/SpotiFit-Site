// Returns the newest GitHub Release that the site should offer.
export default async function handler(req, res) {
  const { RELEASES_REPO, VERCEL_GIT_REPO_OWNER: owner, VERCEL_GIT_REPO_SLUG: slug } = process.env;
  const repo = RELEASES_REPO || `${owner}/${slug}`;
  try {
    const r = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: { Accept: "application/vnd.github+json", "User-Agent": "spotifit-site" },
    });
    let info = { version: null };
    if (r.ok) {
      const rel = await r.json();
      const apk = rel.assets.find((a) => a.name.toLowerCase().endsWith(".apk"));
      if (apk) info = {
        version: rel.tag_name.replace(/^v/i, ""),
        file: apk.browser_download_url,
        size: (apk.size / 1048576).toFixed(1),
        notes: (rel.body || "").trim().slice(0, 300),
      };
    } else if (r.status !== 404) {
      throw new Error(`GitHub ${r.status}`);
    }
    // Cached on Vercel for 5 minutes to stay within GitHub's rate limit
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=300, stale-while-revalidate=600");
    res.status(200).json(info);
  } catch (e) {
    console.error(e);
    res.setHeader("Cache-Control", "no-store");
    res.status(502).json({ error: "release lookup failed" });
  }
}
