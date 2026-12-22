/**
 * 按“屏幕可容纳的视觉行数”把章节正文拆成一页一页的短页。
 * 同时保留原文换行，适合小说段落和一行一句的诗词。
 */
export function paginateText(
  text: string,
  charsPerLine: number,
  linesPerPage: number,
): string[] {
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const maxChars = Math.max(1, charsPerLine) * Math.max(1, linesPerPage);
  const pages: string[] = [];
  let current: string[] = [];
  let usedLines = 0;

  function flush() {
    const page = current.join('\n').trim();
    if (page) {
      pages.push(page);
    }
    current = [];
    usedLines = 0;
  }

  for (const rawLine of normalized.split('\n')) {
    const line = rawLine.trimEnd();
    const visibleChars = line.trim().length;
    const visualLines =
      visibleChars === 0 ? 1 : Math.max(1, Math.ceil(visibleChars / charsPerLine));

    if (visualLines > linesPerPage) {
      flush();
      for (let start = 0; start < line.length; start += maxChars) {
        const chunk = line.slice(start, start + maxChars).trim();
        if (chunk) {
          pages.push(chunk);
        }
      }
      continue;
    }

    if (current.length > 0 && usedLines + visualLines > linesPerPage) {
      flush();
    }
    current.push(line);
    usedLines += visualLines;
  }

  flush();
  return pages.length > 0 ? pages : [text];
}
