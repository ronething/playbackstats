import { inflate } from "fflate"

export interface ZipEntry {
  name: string
  flags: number
  compressionMethod: number
  compressedSize: number
  uncompressedSize: number
  localHeaderOffset: number
}

export interface ZipLimits {
  archiveBytes: number
  fileCount: number
  entryBytes: number
  totalUncompressedBytes: number
}

export type ZipReaderErrorCode = "unsupported_format" | "memory_exhaustion" | "invalid_utf8"

export class ZipReaderError extends Error {
  readonly code: ZipReaderErrorCode

  constructor(code: ZipReaderErrorCode, message: string) {
    super(message)
    this.name = "ZipReaderError"
    this.code = code
  }
}

const ZIP_LOCAL_FILE_HEADER = 0x04034b50
const ZIP_CENTRAL_DIRECTORY_HEADER = 0x02014b50
const ZIP_END_OF_CENTRAL_DIRECTORY = 0x06054b50
const MAX_EOCD_SEARCH_BYTES = 65_557

function findEndOfCentralDirectory(bytes: Uint8Array): number {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const firstOffset = Math.max(0, bytes.length - MAX_EOCD_SEARCH_BYTES)
  for (let offset = bytes.length - 22; offset >= firstOffset; offset -= 1) {
    if (view.getUint32(offset, true) !== ZIP_END_OF_CENTRAL_DIRECTORY) continue
    const commentLength = view.getUint16(offset + 20, true)
    if (offset + 22 + commentLength === bytes.length) return offset
  }
  throw new ZipReaderError("unsupported_format", "The selected archive is not a supported ZIP file.")
}

export function inspectZipArchive(bytes: Uint8Array, limits: ZipLimits): ZipEntry[] {
  if (bytes.byteLength > limits.archiveBytes) {
    throw new ZipReaderError("memory_exhaustion", "The ZIP archive exceeds the compressed-size limit.")
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const eocdOffset = findEndOfCentralDirectory(bytes)
  const diskNumber = view.getUint16(eocdOffset + 4, true)
  const centralDirectoryDisk = view.getUint16(eocdOffset + 6, true)
  const entriesOnDisk = view.getUint16(eocdOffset + 8, true)
  const entryCount = view.getUint16(eocdOffset + 10, true)
  const centralDirectorySize = view.getUint32(eocdOffset + 12, true)
  const centralDirectoryOffset = view.getUint32(eocdOffset + 16, true)

  if (
    diskNumber !== 0 ||
    centralDirectoryDisk !== 0 ||
    entriesOnDisk !== entryCount ||
    entryCount === 0xffff ||
    centralDirectorySize === 0xffffffff ||
    centralDirectoryOffset === 0xffffffff
  ) {
    throw new ZipReaderError("unsupported_format", "Multi-disk and ZIP64 archives are not supported.")
  }
  if (entryCount > limits.fileCount) {
    throw new ZipReaderError("memory_exhaustion", "The ZIP archive contains too many files.")
  }
  if (centralDirectoryOffset + centralDirectorySize > bytes.length) {
    throw new ZipReaderError("unsupported_format", "The ZIP central directory is incomplete.")
  }

  const decoder = new TextDecoder("utf-8", { fatal: false })
  const entries: ZipEntry[] = []
  let totalUncompressedBytes = 0
  let offset = centralDirectoryOffset

  for (let index = 0; index < entryCount; index += 1) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== ZIP_CENTRAL_DIRECTORY_HEADER) {
      throw new ZipReaderError("unsupported_format", "The ZIP central directory contains an invalid entry.")
    }

    const flags = view.getUint16(offset + 8, true)
    const compressionMethod = view.getUint16(offset + 10, true)
    const compressedSize = view.getUint32(offset + 20, true)
    const uncompressedSize = view.getUint32(offset + 24, true)
    const fileNameLength = view.getUint16(offset + 28, true)
    const extraFieldLength = view.getUint16(offset + 30, true)
    const commentLength = view.getUint16(offset + 32, true)
    const localHeaderOffset = view.getUint32(offset + 42, true)
    const entryEnd = offset + 46 + fileNameLength + extraFieldLength + commentLength

    if (entryEnd > bytes.length || compressedSize === 0xffffffff || uncompressedSize === 0xffffffff) {
      throw new ZipReaderError("unsupported_format", "The ZIP contains an unsupported ZIP64 or truncated entry.")
    }
    if (uncompressedSize > limits.entryBytes) {
      throw new ZipReaderError("memory_exhaustion", "A file inside the ZIP exceeds the size limit.")
    }

    totalUncompressedBytes += uncompressedSize
    if (totalUncompressedBytes > limits.totalUncompressedBytes) {
      throw new ZipReaderError("memory_exhaustion", "The ZIP expands beyond the total size limit.")
    }

    const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + fileNameLength)).replaceAll("\\", "/")
    entries.push({ name, flags, compressionMethod, compressedSize, uncompressedSize, localHeaderOffset })
    offset = entryEnd
  }

  return entries
}

export async function extractZipEntryBytes(bytes: Uint8Array, entry: ZipEntry): Promise<Uint8Array> {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const offset = entry.localHeaderOffset
  if (offset + 30 > bytes.length || view.getUint32(offset, true) !== ZIP_LOCAL_FILE_HEADER) {
    throw new ZipReaderError("unsupported_format", "The ZIP contains an invalid local file header.")
  }
  const localFlags = view.getUint16(offset + 6, true)
  const localCompressionMethod = view.getUint16(offset + 8, true)
  if ((entry.flags & 0x1) !== 0 || (localFlags & 0x1) !== 0) {
    throw new ZipReaderError("unsupported_format", "Encrypted ZIP entries are not supported.")
  }
  if (localCompressionMethod !== entry.compressionMethod) {
    throw new ZipReaderError("unsupported_format", "The ZIP entry headers disagree on the compression method.")
  }

  const fileNameLength = view.getUint16(offset + 26, true)
  const extraFieldLength = view.getUint16(offset + 28, true)
  const dataOffset = offset + 30 + fileNameLength + extraFieldLength
  const dataEnd = dataOffset + entry.compressedSize
  if (dataEnd > bytes.length) {
    throw new ZipReaderError("unsupported_format", "The ZIP entry is truncated.")
  }

  const compressed = bytes.subarray(dataOffset, dataEnd)
  if (entry.compressionMethod === 0) return compressed.slice()
  if (entry.compressionMethod !== 8) {
    throw new ZipReaderError("unsupported_format", "The ZIP uses an unsupported compression method.")
  }

  return new Promise<Uint8Array>((resolve, reject) => {
    inflate(compressed, { size: entry.uncompressedSize }, (error, output) => {
      if (error) {
        reject(new ZipReaderError("unsupported_format", "An entry in the ZIP could not be decompressed."))
        return
      }
      resolve(output)
    })
  }).catch((error) => {
    if (error instanceof ZipReaderError) throw error
    if (error instanceof RangeError) {
      throw new ZipReaderError("memory_exhaustion", "The browser ran out of memory while expanding the ZIP.")
    }
    throw new ZipReaderError("unsupported_format", "An entry in the ZIP could not be decompressed.")
  })
}

export async function readZipEntryUtf8(bytes: Uint8Array, entry: ZipEntry): Promise<string> {
  const entryBytes = await extractZipEntryBytes(bytes, entry)
  if (entryBytes.byteLength !== entry.uncompressedSize) {
    throw new ZipReaderError("unsupported_format", "An extracted ZIP entry size did not match the archive.")
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(entryBytes)
  } catch (error) {
    if (error instanceof RangeError) {
      throw new ZipReaderError("memory_exhaustion", "The browser ran out of memory while decoding the ZIP entry.")
    }
    throw new ZipReaderError("invalid_utf8", "An entry in the ZIP is not valid UTF-8 text.")
  }
}
