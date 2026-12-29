// Go's //go:embed excludes files in subdirectories whose names start with '_'
// or '.' unless the `all:` prefix is used. Rolldown turns virtual module IDs
// like '\0plugin-vue:export-helper' into leading underscores, so strip leading
// '_' and '.' from every path segment in addition to standard sanitization.
const UNSAFE_FILENAME_CHARS = new Set('"#$&*+,:;<=>?[\\]^`{|}')
const DRIVE_LETTER_RE = /^[a-z]:/i

export function sanitizeOutputFileName(name: string): string {
  const drive = DRIVE_LETTER_RE.exec(name)?.[0] ?? ''
  let cleaned = ''
  for (let i = drive.length; i < name.length; i++) {
    const ch = name[i]
    const code = name.charCodeAt(i)
    cleaned += code <= 0x1f || code === 0x7f || UNSAFE_FILENAME_CHARS.has(ch) ? '_' : ch
  }
  const safe = cleaned
    .split('/')
    .map((segment) => {
      if (!segment) return ''
      return segment.replace(/^[._]+/, '') || 'chunk'
    })
    .join('/')
  return drive + (safe || 'chunk')
}
