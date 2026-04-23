import { unzipSync } from "fflate";
import { mergeParseResults, parseJsonString } from "./parse";
import type { ParseResult } from "./types";

const JSON_LIKE = /\.(json|JSON)$/;

function isProbablyJsonPath(path: string): boolean {
  return JSON_LIKE.test(path) && !path.endsWith("/");
}

/**
 * Extract all .json files from a zip blob and merge parse results.
 */
export function parseZipBuffer(buffer: ArrayBuffer, filename?: string): ParseResult {
  let data: Uint8Array;
  try {
    data = new Uint8Array(buffer);
  } catch {
    return {
      shots: [],
      warnings: [],
      errors: [{ message: "Could not read zip buffer", filename }],
    };
  }

  let files: Record<string, Uint8Array>;
  try {
    files = unzipSync(data);
  } catch {
    return {
      shots: [],
      warnings: [],
      errors: [{ message: "Invalid or unsupported zip", filename }],
    };
  }

  let merged: ParseResult = { shots: [], warnings: [], errors: [] };
  const paths = Object.keys(files).filter(isProbablyJsonPath);

  if (paths.length === 0) {
    return mergeParseResults(merged, {
      shots: [],
      warnings: [{ message: "No .json files found in zip", filename }],
      errors: [],
    });
  }

  const decoder = new TextDecoder("utf-8");
  for (const path of paths) {
    const text = decoder.decode(files[path]);
    const part = parseJsonString(text, path);
    merged = mergeParseResults(merged, part);
  }

  return merged;
}

export function isZipFile(file: File): boolean {
  const n = file.name.toLowerCase();
  return n.endsWith(".zip") || file.type === "application/zip";
}
