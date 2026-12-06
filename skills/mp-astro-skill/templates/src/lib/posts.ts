import { getCollection } from 'astro:content';

/** The ONE place that decides what is published. Use it in pages, tags, RSS, llms.txt. */
export async function getPublishedPosts() {
  const posts = await getCollection('posts', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export const postPath = (id: string) => `/blog/${id}/`;
