// Social preview image for every page and article, drawn at build time.
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import satori from 'satori';
import sharp from 'sharp';
import type { APIContext } from 'astro';
import { getPosts } from '../../lib/posts';
import { profile } from '../../data/profile';
import { createFuzzer, CLASSES } from '../../lib/toyfuzz.js';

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
  const f = createFuzzer(7);
  for (let i = 0; i < 700; i++) f.step();
  const shades = ['#edf1ef', '#c3d9cf', '#8db8a4', '#4d8a70', '#24614a'];
  const cells = [...f.hits].map((n) => el({ width: 30, height: 42, margin: 2, background: shades[n ? Math.min(4, 1 + Math.floor(Math.log10(n))) : 0] }));
  const title = String(props.title);
  const svg = await satori(
    el({ boxSizing: 'border-box', width: 1200, height: 630, background: '#ffffff', color: '#1a211e', padding: 60, justifyContent: 'space-between', fontFamily: 'Archivo' }, [
      el({ width: 610, flexDirection: 'column', justifyContent: 'space-between' }, [
        el({ fontSize: title.length > 60 ? 54 : 68, fontWeight: 800, lineHeight: 1.08 }, title),
        el({ fontSize: 28, fontWeight: 700 }, `${profile.name}, ${new URL(import.meta.env.SITE).host}`),
      ]),
      el({ width: CLASSES.length * 34, flexWrap: 'wrap', alignContent: 'center' }, cells),
    ]) as any,
    { width: 1200, height: 630, fonts: [
      { name: 'Archivo', data: await font(800), weight: 800 },
      { name: 'Archivo', data: await font(700), weight: 700 },
    ] },
  );
  const png = await sharp(Buffer.from(svg)).png().toBuffer();
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
}
