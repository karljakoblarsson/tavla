import { marked } from 'marked';

// Enable GFM (GitHub Flavored Markdown) which includes task lists
marked.use({ gfm: true });

export function renderMarkdown(source: string): string {
  const raw = marked(source) as string;
  // Remove 'disabled' attribute from task-list checkboxes to make them interactive
  return raw.replace(/(<input\b[^>]*?)\s+disabled(?:="[^"]*")?/gi, '$1');
}

export function toggleMarkdownCheckbox(md: string, index: number): string {
  let count = 0;
  return md.replace(/- \[([ xX])\]/g, (match, state) => {
    if (count++ === index) {
      return state.trim() === '' ? '- [x]' : '- [ ]';
    }
    return match;
  });
}
