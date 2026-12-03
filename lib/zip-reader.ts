import { Inflate, inflate } from "fflate"

export type ZipSource = Uint8Array | Blob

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
  centralDirectoryBytes?: number
}

export type ZipReaderErrorCode = "unsupported_format" | "memory_exhaustion" | "invalid_utf8"

export type ZipReaderErrorReason =
  | "archive_too_large"
  | "too_many_entries"
  | "central_directory_too_large"
  | "entry_too_large"
  | "invalid_zip"
  | "multi_disk_zip"
  | "encrypted_zip"
  | "header_mismatch"
  | "truncated_zip"
  | "unsupported_compression"
  | "inflate_failed"
  | "size_mismatch"
  | "invalid_utf8"
  | "out_of_memory"

export class ZipReaderError extends Error {
  readonly code: ZipReaderErrorCode
  readonly reason: ZipReaderErrorReason

  constructor(code: ZipReaderErrorCode, message: string, reason: ZipReaderErrorReason = "invalid_zip") {
    super(message)
    this.name = "ZipReaderError"
    this.code = code
    this.reason = reason
  }
}

const ZIP_LOCAL_FILE_HEADER = 0x04034b50
const ZIP_CENTRAL_DIRECTORY_HEADER = 0x02014b50
const ZIP_END_OF_CENTRAL_DIRECTORY = 0x06054b50
const ZIP64_EOCD_LOCATOR = 0x07064b50
const ZIP64_EOCD_RECORD = 0x06064b50
const ZIP64_EXTRA_HEADER_ID = 0x0001
const MAX_EOCD_SEARCH_BYTES = 65_557
const DEFAULT_MAX_CENTRAL_DIRECTORY_BYTES = 32 * 1024 * 1024

function sourceByteLength(source: ZipSource): number {
  return source instanceof Uint8Array ? source.byteLength : source.size
}

async function readSourceRange(source: ZipSource, start: number, end: number): Promise<Uint8Array> {
  if (source instanceof Uint8Array) {
    return source.subarray(start, end)
  }
  return new Uint8Array(await source.slice(start, end).arrayBuffer())
}

function readUint64LE(view: DataView, offset: number): number {
  const low = view.getUint32(offset, true)
  const high = view.getUint32(offset + 4, true)
  const value = high * 0x1_0000_0000 + low
  if (!Number.isSafeInteger(value)) {
    throw new ZipReaderError("memory_exhaustion", "A ZIP64 field exceeds safe JavaScript size bounds.", "entry_too_large")
  }
  return value
}

function findEndOfCentralDirectoryOffset(tailBytes: Uint8Array): number {
  const view = new DataView(tailBytes.buffer, tailBytes.byteOffset, tailBytes.byteLength)
  for (let offset = tailBytes.length - 22; offset >= 0; offset -= 1) {
    if (view.getUint32(offset, true) !== ZIP_END_OF_CENTRAL_DIRECTORY) continue
    const commentLength = view.getUint16(offset + 20, true)
    if (offset + 22 + commentLength === tailBytes.length) return offset
  }
  throw new ZipReaderError("unsupported_format", "The selected archive is not a supported ZIP file.", "invalid_zip")
}

function parseZip64ExtraField(
  bytes: Uint8Array,
  extraStart: number,
  extraLength: number,
  entry: { compressedSize: number; uncompressedSize: number; localHeaderOffset: number },
): void {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let cursor = extraStart
  const extraEnd = extraStart + extraLength

  while (cursor + 4 <= extraEnd) {
    const headerId = view.getUint16(cursor, true)
    const dataSize = view.getUint16(cursor + 2, true)
    const dataStart = cursor + 4
    const dataEnd = dataStart + dataSize
    if (dataEnd > extraEnd) break

    if (headerId === ZIP64_EXTRA_HEADER_ID) {
      let fieldOffset = dataStart
      if (entry.uncompressedSize === 0xffffffff) {
        if (fieldOffset + 8 > dataEnd) {
          throw new ZipReaderError("unsupported_format", "The ZIP64 uncompressed size field is truncated.", "truncated_zip")
        }
        entry.uncompressedSize = readUint64LE(view, fieldOffset)
        fieldOffset += 8
      }
      if (entry.compressedSize === 0xffffffff) {
        if (fieldOffset + 8 > dataEnd) {
          throw new ZipReaderError("unsupported_format", "The ZIP64 compressed size field is truncated.", "truncated_zip")
        }
        entry.compressedSize = readUint64LE(view, fieldOffset)
        fieldOffset += 8
      }
      if (entry.localHeaderOffset === 0xffffffff) {
        if (fieldOffset + 8 > dataEnd) {
          throw new ZipReaderError("unsupported_format", "The ZIP64 local header offset is truncated.", "truncated_zip")
        }
        entry.localHeaderOffset = readUint64LE(view, fieldOffset)
      }
      return
    }
    cursor = dataEnd
  }

  throw new ZipReaderError("unsupported_format", "The ZIP contains a ZIP64 sentinel without a ZIP64 extra field.", "invalid_zip")
}

export async function inspectZipArchive(source: ZipSource, limits: ZipLimits): Promise<ZipEntry[]> {
  const totalBytes = sourceByteLength(source)
  if (totalBytes > limits.archiveBytes) {
    throw new ZipReaderError("memory_exhaustion", "The ZIP archive exceeds the archive size limit.", "archive_too_large")
  }
  if (totalBytes < 22) {
    throw new ZipReaderError("unsupported_format", "The selected archive is not a supported ZIP file.", "invalid_zip")
  }

  const tailStart = Math.max(0, totalBytes - MAX_EOCD_SEARCH_BYTES)
  const tailBytes = await readSourceRange(source, tailStart, totalBytes)
  const tailView = new DataView(tailBytes.buffer, tailBytes.byteOffset, tailBytes.byteLength)
  const eocdTailOffset = findEndOfCentralDirectoryOffset(tailBytes)
  const eocdAbsoluteOffset = tailStart + eocdTailOffset

  let diskNumber = tailView.getUint16(eocdTailOffset + 4, true)
  let centralDirectoryDisk = tailView.getUint16(eocdTailOffset + 6, true)
  let entriesOnDisk = tailView.getUint16(eocdTailOffset + 8, true)
  let entryCount = tailView.getUint16(eocdTailOffset + 10, true)
  let centralDirectorySize = tailView.getUint32(eocdTailOffset + 12, true)
  let centralDirectoryOffset = tailView.getUint32(eocdTailOffset + 16, true)

  const needsZip64 =
    diskNumber === 0xffff ||
    centralDirectoryDisk === 0xffff ||
    entriesOnDisk === 0xffff ||
    entryCount === 0xffff ||
    centralDirectorySize === 0xffffffff ||
    centralDirectoryOffset === 0xffffffff

  if (needsZip64) {
    const locatorOffset = eocdAbsoluteOffset - 20
    if (locatorOffset < 0) {
      throw new ZipReaderError("unsupported_format", "The ZIP64 locator is missing.", "invalid_zip")
    }
    const locatorBytes = await readSourceRange(source, locatorOffset, eocdAbsoluteOffset)
    const locatorView = new DataView(locatorBytes.buffer, locatorBytes.byteOffset, locatorBytes.byteLength)
    if (locatorView.getUint32(0, true) !== ZIP64_EOCD_LOCATOR) {
      throw new ZipReaderError("unsupported_format", "The ZIP64 end-of-central-directory locator is invalid.", "invalid_zip")
    }
    const zip64Disk = locatorView.getUint32(4, true)
    const zip64EocdOffset = readUint64LE(locatorView, 8)
    const totalDisks = locatorView.getUint32(16, true)
    if (zip64Disk !== 0 || totalDisks > 1) {
      throw new ZipReaderError("unsupported_format", "Multi-disk ZIP archives are not supported.", "multi_disk_zip")
    }
    if (zip64EocdOffset + 56 > totalBytes) {
      throw new ZipReaderError("unsupported_format", "The ZIP64 central directory header is truncated.", "truncated_zip")
    }
    const zip64Bytes = await readSourceRange(source, zip64EocdOffset, zip64EocdOffset + 56)
    const zip64View = new DataView(zip64Bytes.buffer, zip64Bytes.byteOffset, zip64Bytes.byteLength)
    if (zip64View.getUint32(0, true) !== ZIP64_EOCD_RECORD) {
      throw new ZipReaderError("unsupported_format", "The ZIP64 end-of-central-directory record is invalid.", "invalid_zip")
    }
    diskNumber = zip64View.getUint32(16, true)
    centralDirectoryDisk = zip64View.getUint32(20, true)
    entriesOnDisk = readUint64LE(zip64View, 24)
    entryCount = readUint64LE(zip64View, 32)
    centralDirectorySize = readUint64LE(zip64View, 40)
    centralDirectoryOffset = readUint64LE(zip64View, 48)
  }

  if (diskNumber !== 0 || centralDirectoryDisk !== 0 || entriesOnDisk !== entryCount) {
    throw new ZipReaderError("unsupported_format", "Multi-disk ZIP archives are not supported.", "multi_disk_zip")
  }
  if (entryCount > limits.fileCount) {
    throw new ZipReaderError("memory_exhaustion", "The ZIP archive contains too many files.", "too_many_entries")
  }
  const maxCentralDirectoryBytes = limits.centralDirectoryBytes ?? DEFAULT_MAX_CENTRAL_DIRECTORY_BYTES
  if (centralDirectorySize > maxCentralDirectoryBytes) {
    throw new ZipReaderError(
      "memory_exhaustion",
      "The ZIP central directory exceeds the local safety limit.",
      "central_directory_too_large",
    )
  }
  if (centralDirectoryOffset + centralDirectorySize > totalBytes) {
    throw new ZipReaderError("unsupported_format", "The ZIP central directory is incomplete.", "truncated_zip")
  }

  const cdBytes = await readSourceRange(source, centralDirectoryOffset, centralDirectoryOffset + centralDirectorySize)
  const cdView = new DataView(cdBytes.buffer, cdBytes.byteOffset, cdBytes.byteLength)
  const decoder = new TextDecoder("utf-8", { fatal: false })
  const entries: ZipEntry[] = []
  let offset = 0

  for (let index = 0; index < entryCount; index += 1) {
    if (offset + 46 > cdBytes.length || cdView.getUint32(offset, true) !== ZIP_CENTRAL_DIRECTORY_HEADER) {
      throw new ZipReaderError("unsupported_format", "The ZIP central directory contains an invalid entry.", "invalid_zip")
    }

    const flags = cdView.getUint16(offset + 8, true)
    const compressionMethod = cdView.getUint16(offset + 10, true)
    const sizes = {
      compressedSize: cdView.getUint32(offset + 20, true),
      uncompressedSize: cdView.getUint32(offset + 24, true),
      localHeaderOffset: cdView.getUint32(offset + 42, true),
    }
    const fileNameLength = cdView.getUint16(offset + 28, true)
    const extraFieldLength = cdView.getUint16(offset + 30, true)
    const commentLength = cdView.getUint16(offset + 32, true)
    const nameStart = offset + 46
    const extraStart = nameStart + fileNameLength
    const entryEnd = extraStart + extraFieldLength + commentLength

    if (entryEnd > cdBytes.length) {
      throw new ZipReaderError("unsupported_format", "The ZIP central directory entry is truncated.", "truncated_zip")
    }

    if (
      sizes.compressedSize === 0xffffffff ||
      sizes.uncompressedSize === 0xffffffff ||
      sizes.localHeaderOffset === 0xffffffff
    ) {
      parseZip64ExtraField(cdBytes, extraStart, extraFieldLength, sizes)
    }

    const name = decoder.decode(cdBytes.subarray(nameStart, extraStart)).replaceAll("\\", "/")
    entries.push({
      name,
      flags,
      compressionMethod,
      compressedSize: sizes.compressedSize,
      uncompressedSize: sizes.uncompressedSize,
      localHeaderOffset: sizes.localHeaderOffset,
    })
    offset = entryEnd
  }

  return entries
}

const STREAM_SLICE_BYTES = 1024 * 1024

interface ResolvedZipEntryDataRange {
  dataOffset: number
  dataEnd: number
}

async function resolveZipEntryDataRange(
  source: ZipSource,
  entry: ZipEntry,
  maxEntryBytes?: number,
): Promise<ResolvedZipEntryDataRange> {
  if (maxEntryBytes !== undefined && entry.uncompressedSize > maxEntryBytes) {
    throw new ZipReaderError("memory_exhaustion", "A file inside the ZIP exceeds the size limit.", "entry_too_large")
  }

  const totalBytes = sourceByteLength(source)
  const offset = entry.localHeaderOffset
  if (offset + 30 > totalBytes) {
    throw new ZipReaderError("unsupported_format", "The ZIP contains an invalid local file header.", "truncated_zip")
  }

  const localHeader = await readSourceRange(source, offset, offset + 30)
  const view = new DataView(localHeader.buffer, localHeader.byteOffset, localHeader.byteLength)
  if (view.getUint32(0, true) !== ZIP_LOCAL_FILE_HEADER) {
    throw new ZipReaderError("unsupported_format", "The ZIP contains an invalid local file header.", "invalid_zip")
  }
  const localFlags = view.getUint16(6, true)
  const localCompressionMethod = view.getUint16(8, true)
  if ((entry.flags & 0x1) !== 0 || (localFlags & 0x1) !== 0) {
    throw new ZipReaderError("unsupported_format", "Encrypted ZIP entries are not supported.", "encrypted_zip")
  }
  if (localCompressionMethod !== entry.compressionMethod) {
    throw new ZipReaderError(
      "unsupported_format",
      "The ZIP entry headers disagree on the compression method.",
      "header_mismatch",
    )
  }

  const fileNameLength = view.getUint16(26, true)
  const extraFieldLength = view.getUint16(28, true)
  const dataOffset = offset + 30 + fileNameLength + extraFieldLength
  const dataEnd = dataOffset + entry.compressedSize
  if (dataEnd > totalBytes) {
    throw new ZipReaderError("unsupported_format", "The ZIP entry is truncated.", "truncated_zip")
  }

  return { dataOffset, dataEnd }
}

export async function extractZipEntryBytes(
  source: ZipSource,
  entry: ZipEntry,
  maxEntryBytes?: number,
): Promise<Uint8Array> {
  const { dataOffset, dataEnd } = await resolveZipEntryDataRange(source, entry, maxEntryBytes)
  const compressed = await readSourceRange(source, dataOffset, dataEnd)
  if (entry.compressionMethod === 0) return compressed.slice()
  if (entry.compressionMethod !== 8) {
    throw new ZipReaderError(
      "unsupported_format",
      "The ZIP uses an unsupported compression method.",
      "unsupported_compression",
    )
  }

  return new Promise<Uint8Array>((resolve, reject) => {
    inflate(compressed, { size: entry.uncompressedSize }, (error, output) => {
      if (error) {
        reject(new ZipReaderError("unsupported_format", "An entry in the ZIP could not be decompressed.", "inflate_failed"))
        return
      }
      resolve(output)
    })
  }).catch((error) => {
    if (error instanceof ZipReaderError) throw error
    if (error instanceof RangeError) {
      throw new ZipReaderError("memory_exhaustion", "The browser ran out of memory while expanding the ZIP.", "out_of_memory")
    }
    throw new ZipReaderError("unsupported_format", "An entry in the ZIP could not be decompressed.", "inflate_failed")
  })
}

export async function streamZipEntryBytes(
  source: ZipSource,
  entry: ZipEntry,
  onChunk: (chunk: Uint8Array) => void,
  maxEntryBytes?: number,
): Promise<void> {
  const { dataOffset, dataEnd } = await resolveZipEntryDataRange(source, entry, maxEntryBytes)
  if (entry.compressionMethod !== 0 && entry.compressionMethod !== 8) {
    throw new ZipReaderError(
      "unsupported_format",
      "The ZIP uses an unsupported compression method.",
      "unsupported_compression",
    )
  }

  let totalOutputBytes = 0
  let streamError: unknown = null

  const emitChunk = (chunk: Uint8Array) => {
    if (streamError || chunk.byteLength === 0) return
    totalOutputBytes += chunk.byteLength
    if (maxEntryBytes !== undefined && totalOutputBytes > maxEntryBytes) {
      streamError = new ZipReaderError(
        "memory_exhaustion",
        "A file inside the ZIP exceeds the size limit.",
        "entry_too_large",
      )
      return
    }
    try {
      onChunk(chunk)
    } catch (error) {
      streamError = error
    }
  }

  if (entry.compressionMethod === 0) {
    for (let cursor = dataOffset; cursor < dataEnd; cursor += STREAM_SLICE_BYTES) {
      const slice = await readSourceRange(source, cursor, Math.min(dataEnd, cursor + STREAM_SLICE_BYTES))
      emitChunk(slice)
      if (streamError) throw streamError
    }
  } else {
    const inflater = new Inflate((chunk) => emitChunk(chunk))
    try {
      if (dataOffset === dataEnd) {
        inflater.push(new Uint8Array(0), true)
      } else {
        for (let cursor = dataOffset; cursor < dataEnd; cursor += STREAM_SLICE_BYTES) {
          const nextCursor = Math.min(dataEnd, cursor + STREAM_SLICE_BYTES)
          const slice = await readSourceRange(source, cursor, nextCursor)
          inflater.push(slice, nextCursor >= dataEnd)
          if (streamError) throw streamError
        }
      }
    } catch (error) {
      if (error instanceof ZipReaderError) throw error
      if (streamError) throw streamError
      if (error instanceof RangeError) {
        throw new ZipReaderError("memory_exhaustion", "The browser ran out of memory while expanding the ZIP.", "out_of_memory")
      }
      throw new ZipReaderError("unsupported_format", "An entry in the ZIP could not be decompressed.", "inflate_failed")
    }
  }

  if (streamError) throw streamError
  if (totalOutputBytes !== entry.uncompressedSize) {
    throw new ZipReaderError("unsupported_format", "An extracted ZIP entry size did not match the archive.", "size_mismatch")
  }
}

export async function streamZipEntryUtf8(
  source: ZipSource,
  entry: ZipEntry,
  onTextChunk: (text: string) => void,
  maxEntryBytes?: number,
): Promise<void> {
  const decoder = new TextDecoder("utf-8", { fatal: false })
  await streamZipEntryBytes(
    source,
    entry,
    (chunk) => {
      const text = decoder.decode(chunk, { stream: true })
      if (text) onTextChunk(text)
    },
    maxEntryBytes,
  )
  const trailing = decoder.decode()
  if (trailing) onTextChunk(trailing)
}

export async function readZipEntryUtf8(
  source: ZipSource,
  entry: ZipEntry,
  maxEntryBytes?: number,
): Promise<string> {
  const entryBytes = await extractZipEntryBytes(source, entry, maxEntryBytes)
  if (entryBytes.byteLength !== entry.uncompressedSize) {
    throw new ZipReaderError("unsupported_format", "An extracted ZIP entry size did not match the archive.", "size_mismatch")
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(entryBytes)
  } catch (error) {
    if (error instanceof RangeError) {
      throw new ZipReaderError("memory_exhaustion", "The browser ran out of memory while decoding the ZIP entry.", "out_of_memory")
    }
    throw new ZipReaderError("invalid_utf8", "An entry in the ZIP is not valid UTF-8 text.", "invalid_utf8")
  }
}
