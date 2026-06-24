#!/usr/bin/env node
"use strict";

// savedly — upload a file to SAVEDLY and print a shareable link.
// No account, no size limit.  https://savedly.net
//
// This is a thin client. It only POSTs your file to the public upload
// endpoint and prints the link it returns. It contains none of SAVEDLY's
// server code.

const fs = require("fs");
const path = require("path");

const VERSION = "1.0.0";
const HOST = (process.env.SAVEDLY_HOST || "https://savedly.net").replace(/\/+$/, "");

// Map a few common extensions so videos/images/audio preview inline on the
// link. Anything unknown is uploaded as a generic binary, which still works.
const MIME = {
  mp4: "video/mp4", mov: "video/quicktime", webm: "video/webm", mkv: "video/x-matroska",
  m4v: "video/x-m4v", avi: "video/x-msvideo",
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif",
  webp: "image/webp", svg: "image/svg+xml", heic: "image/heic",
  mp3: "audio/mpeg", wav: "audio/wav", ogg: "audio/ogg", m4a: "audio/mp4", flac: "audio/flac",
  pdf: "application/pdf", zip: "application/zip", rar: "application/vnd.rar",
  "7z": "application/x-7z-compressed", txt: "text/plain", csv: "text/csv", json: "application/json",
};

function help() {
  process.stdout.write(
    `savedly v${VERSION} — upload a file, get a shareable link.\n\n` +
      `Usage:\n` +
      `  savedly <file>        Upload a file and print its link\n` +
      `  savedly --help        Show this help\n` +
      `  savedly --version     Show the version\n\n` +
      `Examples:\n` +
      `  savedly video.mp4\n` +
      `  savedly report.pdf | pbcopy        # copy link to clipboard (macOS)\n\n` +
      `No account, no size limit. Files preview inline on the link.\n` +
      `Powered by https://savedly.net  (set SAVEDLY_HOST for a self-hosted instance)\n`
  );
}

async function main() {
  const arg = process.argv[2];
  if (arg === "-h" || arg === "--help" || arg === undefined) {
    help();
    process.exit(arg === undefined ? 1 : 0);
  }
  if (arg === "-v" || arg === "--version") {
    process.stdout.write(VERSION + "\n");
    process.exit(0);
  }

  if (!fs.existsSync(arg) || !fs.statSync(arg).isFile()) {
    process.stderr.write(`savedly: not a file: ${arg}\n`);
    process.exit(1);
  }

  const name = path.basename(arg);
  const ext = name.includes(".") ? name.split(".").pop().toLowerCase() : "";
  const type = MIME[ext] || "application/octet-stream";

  let res;
  try {
    res = await fetch(`${HOST}/api/upload?plain`, {
      method: "POST",
      headers: {
        "x-filename": encodeURIComponent(name),
        "content-type": type,
        accept: "text/plain",
        "user-agent": `savedly-cli/${VERSION}`,
      },
      body: fs.createReadStream(arg),
      duplex: "half",
    });
  } catch (e) {
    process.stderr.write(`savedly: upload failed (${e.message})\n`);
    process.exit(1);
  }

  const text = (await res.text()).trim();
  if (!res.ok) {
    process.stderr.write(`savedly: upload failed (HTTP ${res.status})${text ? " " + text : ""}\n`);
    process.exit(1);
  }
  process.stdout.write(text + "\n");
}

main();
