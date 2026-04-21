import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

const DATA_DIRECTORY = path.join(process.cwd(), "data");

async function ensureDataDirectory() {
  await mkdir(DATA_DIRECTORY, { recursive: true });
}

export async function readJsonFile<T>(fileName: string, fallbackValue: T): Promise<T> {
  await ensureDataDirectory();
  const filePath = path.join(DATA_DIRECTORY, fileName);

  try {
    const raw = await readFile(filePath, "utf8");
    return JSON.parse(raw) as T;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return fallbackValue;
    }

    throw error;
  }
}

export async function writeJsonFile<T>(fileName: string, data: T): Promise<void> {
  await ensureDataDirectory();
  const targetPath = path.join(DATA_DIRECTORY, fileName);
  const tempPath = `${targetPath}.tmp`;

  await writeFile(tempPath, JSON.stringify(data, null, 2), "utf8");
  await rename(tempPath, targetPath);
}
