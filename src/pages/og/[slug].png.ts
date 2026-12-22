// Social preview image for every page and article, drawn at build time.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import type { APIContext } from 'astro';
import { getPosts } from '../../lib/posts';
import { profile } from '../../data/profile';
import { demos } from '../../lib/demos/index.js';

export async function getStaticPaths() {
  const posts = await getPosts();
  return [
    { params: { slug: 'site' }, props: { title: 'Jafar Sarif, Senior Security Engineer' } },
    ...posts.map((p) => ({ params: { slug: p.id }, props: { title: p.data.title } })),
  ];
}

const el = (style: object, children?: unknown) => ({ type: 'div', props: { style: { display: 'flex', ...style }, children } });

export async function GET({ props }: APIContext) {
  const font = (w: number) => readFile(join(process.cwd(), `node_modules/@fontsource/archivo/files/archivo-latin-${w}-normal.woff`));
  // The art is a real run of the first demo: the input that first got to each step towards the bug.
  // This seed's run has short inputs without spaces.
  const f = demos[0].create(19);
  while (!f.end()) f.step();
  const tile = (c: string) => el({ justifyContent: 'center', alignItems: 'center', width: 40, height: 52, border: '2px solid #dde3e0' }, c);
  const rows = f.reached!.map((r: any, i: number) => {
    const crash = i === f.reached!.length - 1;
    return el({ alignItems: 'center', gap: 6, marginTop: 14 }, [
      ...r.input.map(tile),
      ...(crash ? [el({ marginLeft: 8, fontWeight: 800, color: '#c2410c' }, 'crash')] : []),
    ]);
  });
  const title = String(props.title);
  const svg = await satori(
    el({ boxSizing: 'border-box', width: 1200, height: 630, background: '#ffffff', color: '#1a211e', padding: 60, justifyContent: 'space-between', fontFamily: 'Archivo' }, [
      el({ width: 610, flexDirection: 'column', justifyContent: 'space-between' }, [
        el({ fontSize: title.length > 60 ? 54 : 68, fontWeight: 800, lineHeight: 1.08 }, title),
        el({ fontSize: 28, fontWeight: 700 }, `${profile.name}, ${new URL(import.meta.env.SITE).host}`),
      ]),
      el({ width: 400, flexDirection: 'column', justifyContent: 'center', fontSize: 30, fontWeight: 700 }, rows),
    ]) as any,
    { width: 1200, height: 630, fonts: [
      { name: 'Archivo', data: await font(800), weight: 800 },
      { name: 'Archivo', data: await font(700), weight: 700 },
    ] },
  );
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
}
