import { NextResponse } from "next/server";
import * as cheerio from "cheerio";

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36";

function parseAllTrailsUrl(url) {
  const result = {
    title: "",
  };
  try {
    const urlObj = new URL(url);
    const pathParts = urlObj.pathname.split("/").filter(Boolean);
    if (pathParts[0] === "trail") {
      let slug = pathParts[pathParts.length - 1] || "";
      if (slug) {
        result.title = slug
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");
      }
    }
  } catch {}
  return result;
}

// AllTrails Parsing is disabled due to Datadome blocking. We use the URL path parsing logic to get the title only.
async function parseAllTrails(url) {
  const urlInfo = parseAllTrailsUrl(url);
  return {
    type: "trail",
    title: urlInfo.title || "",
    address: "",
    allTrailsData: null,
  };
}

async function parseGoogleMaps(url) {
  let finalUrl = url;
  let html = "";
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": BROWSER_UA,
        "Accept-Language": "en-US,en;q=0.9",
      },
      redirect: "follow",
    });
    finalUrl = res.url;
    html = await res.text();
  } catch (fetchErr) {
    // Continue parsing with finalUrl in case fetch itself is blocked
  }

  try {
    let title = "";

    if (html) {
      const $ = cheerio.load(html);
      const ogTitle = $('meta[property="og:title"]').attr('content') || $('meta[name="twitter:title"]').attr('content');

      if (ogTitle && ogTitle.toLowerCase() !== "google maps") {
        title = ogTitle.trim();
      }

      if (!title || title.toLowerCase() === "google maps") {
        const pageTitle = $("title").text() || "";
        const cleanTitle = pageTitle.replace(/\s*-\s*Google Maps\s*$/i, "").trim();
        if (cleanTitle && cleanTitle.toLowerCase() !== "google-maps" && cleanTitle.toLowerCase() !== "google maps") {
          title = cleanTitle;
        }
      }
    }

    if (!title || title.toLowerCase() === "google maps") {
      const placeMatch = finalUrl.match(/\/place\/([^/@\?&]+)/) || finalUrl.match(/\/search\/([^/@\?&]+)/);
      if (placeMatch) {
        title = decodeURIComponent(placeMatch[1]).replace(/\+/g, " ").trim();
      }
    }

    if (!title || title.toLowerCase() === "google maps" || title === "Google Maps Location") {
      title = "";
    }

    return {
      type: "maps",
      title: title,
      address: "",
      mapsLink: finalUrl,
    };
  } catch (err) {
    let fallbackTitle = "";
    const placeMatch = finalUrl.match(/\/place\/([^/@\?&]+)/) || finalUrl.match(/\/search\/([^/@\?&]+)/);
    if (placeMatch) {
      fallbackTitle = decodeURIComponent(placeMatch[1]).replace(/\+/g, " ").trim();
    }
    return {
      type: "maps",
      title: fallbackTitle,
      address: "",
      mapsLink: finalUrl,
    };
  }
}

async function parseGenericUrl(url) {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": BROWSER_UA },
      redirect: "follow",
    });
    const html = await res.text();
    const $ = cheerio.load(html);

    const title = $("title").text().trim();
    const description = $('meta[name="description"]').attr("content") || "";

    return {
      type: "generic",
      title: title || url,
      notes: description,
      sourceUrl: res.url,
    };
  } catch (err) {
    return { type: "generic", title: url, error: err.message };
  }
}

export async function POST(request) {
  try {
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json({ error: "url is required" }, { status: 400 });
    }

    let result;

    if (url.includes("alltrails.com")) {
      result = await parseAllTrails(url);
    } else if (
      url.includes("google.com/maps") ||
      url.includes("maps.google.com") ||
      url.includes("maps.app.goo.gl") ||
      url.includes("goo.gl/maps")
    ) {
      result = await parseGoogleMaps(url);
    } else {
      result = await parseGenericUrl(url);
    }

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
