import 'dotenv/config';
import { readFileSync } from 'node:fs';
import { db } from '../lib/db';
import { slugify } from '../lib/site';
import { CANDIDATES, CATEGORIES, FEATURED } from './candidates';

type FeedItem = { id: string; title: string; images: string[]; price: number; salePrice?: number; color?: string; size?: string; material?: string; pattern?: string };

/**
 * Safe to run again: it only adds what is missing and never changes existing rows.
 * SEED_DEMO=true (local databases only) also publishes the drafts with stock so the shop can be tried out.
 */
async function main() {
  const demo = process.env.SEED_DEMO === 'true';
  if (demo && !['localhost', '127.0.0.1'].includes(new URL(process.env.DATABASE_URL!).hostname)) {
    throw new Error('SEED_DEMO publishes unconfirmed products, so it only runs against a local database.');
  }

  await db.storeSettings.createMany({ data: [{ id: 1 }], skipDuplicates: true });
  await db.category.createMany({ data: CATEGORIES.map((c, position) => ({ ...c, position, seoDescription: c.description })), skipDuplicates: true });
  await db.redirect.createMany({
    data: [['womens-clothing', '/shop'], ['costumes', '/category/lolita-fashion'], ['mens-clothing', '/shop'], ['mens-shoes', '/category/shoes']].map(([s, to]) => ({ from: `/category/${s}`, to })),
    skipDuplicates: true,
  });
  if ((await db.shippingSettings.count()) === 0) {
    // Example values, switched off until the owner sets real ones.
    await db.shippingSettings.create({ data: { name: 'UK standard delivery', price: 495, minDays: 5, maxDays: 10, active: demo } });
  }

  const feed = new Map((JSON.parse(readFileSync('data/products.json', 'utf8')) as FeedItem[]).map((p) => [String(p.id), p]));
  const categories = new Map((await db.category.findMany()).map((c) => [c.slug, c.id]));
  const have = new Set((await db.product.findMany({ where: { legacyId: { not: null } }, select: { legacyId: true } })).map((p) => p.legacyId));
  const active = await db.product.count({ where: { status: 'ACTIVE' } });
  let added = 0;
  for (const [i, [id, category, name, short, colour]] of CANDIDATES.entries()) {
    if (have.has(id)) continue;
    const f = feed.get(id);
    const categoryId = categories.get(category);
    if (!f || !categoryId) { console.warn(`Skipped ${id}: not in the feed, or its category is missing`); continue; }
    const clash = f.color && f.color.replace('Gray', 'Grey') !== colour ? ` The feed gives the colour as "${f.color}" but the photo shows ${colour}: check which one the supplier will send.` : '';
    const specs = [['Colour', colour], ['Material', f.material], ['Pattern', f.pattern]].filter((s): s is [string, string] => Boolean(s[1]) && !/^other$/i.test(s[1]!)).map(([n, value]) => ({ name: n, value }));
    const live = demo && active + added < 50;
    await db.product.create({
      data: {
        legacyId: id, name, slug: slugify(name), categoryId, shortDescription: short,
        description: `${short}\n\nNot sure about the fit? Take your measurements with our [size guide](/size-guide) and compare before you order.`,
        price: Math.round((f.salePrice || f.price) * 100),
        specifications: specs, featured: FEATURED.includes(id),
        status: live ? 'ACTIVE' : 'DRAFT', supplyConfirmed: live, publishedAt: live ? new Date(Date.now() - i * 3_600_000) : null,
        adminNotes: `Imported from the Milanoo affiliate feed (ID ${id}: "${f.title}"). The price is the partner's own retail price, not yours. Before publishing confirm: supplier and cost, right to use the images, material, sizes and stock.${clash}`,
        images: { create: [...new Set(f.images)].map((url, position) => ({ url, position, alt: position === 0 ? name : `${name}, alternative view` })) },
        variants: { create: { sku: `TAV-${id}`, colour, size: f.size ?? '', inventory: { create: { quantity: live ? 10 : 0 } } } },
      },
    });
    added++;
  }

  if ((await db.blogPost.count()) === 0) {
    await db.blogPost.createMany({ data: POSTS.map((p) => ({ ...p, slug: slugify(p.title), published: demo, publishedAt: demo ? new Date() : null })) });
  }
  console.log(`Added ${added} products${demo ? ' as active demo stock' : ' as drafts'}.`);
}

const POSTS = [
  {
    title: 'How to choose a full-length coat', excerpt: 'Hem, shoulders and layers: three checks that decide whether a long coat looks grand or gets in the way.',
    body: `A long coat does most of the work of an outfit. It also has more ways to go wrong than a short one. Check these before you buy.

## Start with the hem
Measure from the base of your neck, down your back, to where you want the coat to end. Mid-calf is the easiest length to live with. Ankle length looks more dramatic, but you'll need to lift it on stairs and escalators.

Take the measurement in the shoes you'll wear most. A heel changes where the hem lands.

## Then the shoulders
The shoulder is the hardest part of a coat to alter, so let it decide your size. The seam should sit at the edge of your shoulder, or slightly past it over a thick jumper. A waist can be taken in later.

## Leave room to move
Put on your thickest layer, measure your bust over it, and compare that with the coat. Then think about reaching, driving and sitting down.

## Belted or flared?
A tie belt lets you adjust the waist day to day. A flared skirt gives movement and leaves room for a full dress underneath. A straight cut is the simplest to wear with trousers.

[See our coats](/category/coats) or use the [size guide](/size-guide).`,
  },
  {
    title: 'What to wear over a wedding dress', excerpt: 'Capes, wraps, jackets and sheer tops compared, with advice on necklines and weather.',
    body: `A cover-up can keep you warm, meet a venue's dress rules or change your look between the ceremony and the party. The right one depends mostly on your neckline.

## Match the neckline
- **Strapless or sweetheart:** almost anything works. An off-shoulder tulle wrap keeps the line open.
- **V-neck:** choose a piece that is also open at the front, so the two shapes don't compete.
- **High neck:** pick a cape or jacket that fastens low or not at all.

## Think about warmth honestly
Tulle, chiffon and organza add coverage, not heat. For a winter wedding, plan a coat for outdoor photographs and keep the sheer layer for indoors.

## Match the white
White, ivory and cream look different side by side. Compare fabrics in daylight before the day, not under shop lights.

## Practise taking it off
If you'll remove it between the ceremony and the dancing, try it with your hair and veil in place. Small buttons take longer than you expect.

[See wedding and evening pieces](/category/wedding).`,
  },
];

main().then(() => db.$disconnect()).catch((e) => { console.error(e); process.exit(1); });
