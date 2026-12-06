// Optional: plain-Markdown site map for LLM tools (https://llmstxt.org).
import type { APIRoute } from 'astro';
import { getPublishedPosts, postPath } from '../lib/posts';
import { SITE } from '../site';

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPublishedPosts();
  const url = (p: string) => new URL(p, site).href;
  const body = [
    `# ${SITE.name}`,
    '',
    `> ${SITE.description}`,
    '',
    '## Posts',
    ...posts.map((p) => `- [${p.data.title}](${url(postPath(p.id))}): ${p.data.description}`),
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
