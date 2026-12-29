/**
 * Fifty pieces shortlisted from the former affiliate feed (data/products.json).
 * [feed id, category slug, name, one-line description of what the photo and listing show, colour in the photo]
 * The colour is ours because the feed often gives another variant's colour for the same photo.
 * They are imported as DRAFTS. Nothing here says we can supply them: the owner decides that.
 */
export const CATEGORIES = [
  { slug: 'coats', name: 'Coats', description: 'Full-length, belted and faux fur coats with enough skirt or collar to be the whole outfit.', seoTitle: 'Women’s Long Coats and Faux Fur Coats' },
  { slug: 'vintage-dresses', name: 'Vintage Dresses', description: 'Fitted waists and full skirts with a 1950s line, for parties, dances and summer weddings.', seoTitle: '1950s Vintage-Style Dresses' },
  { slug: 'wedding', name: 'Wedding and Evening', description: 'Evening gowns, bridal capes and cover-ups for the ceremony and everything after it.', seoTitle: 'Evening Dresses, Bridal Capes and Wraps' },
  { slug: 'lolita-fashion', name: 'Lolita Fashion', description: 'Ruffled blouses, capes and dresses cut for classic, sweet and gothic lolita silhouettes.', seoTitle: 'Lolita Fashion: Dresses, Blouses and Capes' },
  { slug: 'shoes', name: 'Shoes and Boots', description: 'Ankle boots, Mary Janes and heels to finish the outfit.', seoTitle: 'Women’s Ankle Boots, Mary Janes and Heels' },
];

export const FEATURED = ['1077598', '1077614', '1042328'];

export const CANDIDATES: [string, string, string, string, string][] = [
  ['1077598', 'coats', 'Emerald Shawl-Collar Maxi Coat', 'A floor-sweeping green coat with a wide shawl collar, patch pockets and a tie belt.', 'Green'],
  ['1077614', 'coats', 'Burgundy Belted Maxi Coat', 'A deep red double-breasted coat with a belted waist and a full, flared skirt.', 'Burgundy'],
  ['1077630', 'coats', 'Grey Shawl-Collar Long Coat', 'A soft grey full-length coat with a shawl collar and a gently flared hem.', 'Grey'],
  ['978942', 'coats', 'Camel Hooded Maxi Coat', 'A clean, straight hooded coat in camel that falls to the ankle.', 'Camel'],
  ['1077156', 'coats', 'White Coat with Faux Fur Cuffs', 'A short double-breasted coat in white, finished with fluffy faux fur cuffs.', 'White'],
  ['1077020', 'coats', 'Ivory A-Line Midi Coat', 'A white coat with a shaped lapel, a fitted waist and an A-line skirt.', 'Ivory'],
  ['1054180', 'coats', 'Cream Wide-Lapel Wrap Coat', 'An easy, belted wrap coat with an oversized lapel.', 'Cream'],
  ['1054144', 'coats', 'Black Hooded Flared Coat', 'A black A-line coat with a hood, a belted waist and a swinging hem.', 'Black'],
  ['1054128', 'coats', 'Slate Belted Flared Coat', 'A long grey coat with a narrow belt and a full skirt that moves as you walk.', 'Grey'],
  ['1035286', 'coats', 'Black Double-Breasted Maxi Coat', 'A long black coat with a large lapel, double-breasted front and belted waist.', 'Black'],
  ['1055432', 'coats', 'Toffee Faux Fur Long Coat', 'An oversized long faux fur coat in warm brown with a notched lapel.', 'Brown'],
  ['1032234', 'coats', 'Oatmeal Faux Fur Midi Coat', 'A pale, deep-pile faux fur coat with a notched lapel.', 'Cream'],
  ['1049996', 'vintage-dresses', 'Green Lace-Yoke Swing Dress', 'A swing dress with a lace yoke, short sleeves and a full skirt.', 'Green'],
  ['1082570', 'vintage-dresses', 'Plum V-Neck Swing Dress', 'A V-neck dress with a ruched bust, short sleeves and an A-line skirt.', 'Plum'],
  ['1089892', 'vintage-dresses', 'Red Contrast-Collar Swing Dress', 'A button-front midi dress with a mesh panel and contrast collar.', 'Red'],
  ['1089214', 'vintage-dresses', 'Rose Bow-Shoulder Swing Dress', 'A sleeveless pink dress with bow shoulders and a full skirt.', 'Pink'],
  ['1085892', 'vintage-dresses', 'Blue Check Halter Dress', 'A fitted halter dress in blue check with an A-line skirt.', 'Blue'],
  ['1085080', 'vintage-dresses', 'Lilac Embroidered Mesh Dress', 'A floral midi dress with an embroidered mesh overlay and illusion neckline.', 'Lilac'],
  ['1082596', 'vintage-dresses', 'Sailor-Collar Swing Dress', 'A sleeveless A-line dress with a sailor collar and a bow at the neck.', 'White'],
  ['1015012', 'vintage-dresses', 'Cobalt Keyhole Swing Dress', 'A short-sleeved dress with a keyhole neckline and a swing skirt.', 'Blue'],
  ['972224', 'vintage-dresses', 'Lemon Print Shirt Dress', 'A knee-length shirt dress with a turn-down collar and a sash waist.', 'Yellow'],
  ['1093444', 'vintage-dresses', 'Garden Floral Swing Dress', 'A sleeveless V-neck midi with a bold floral print and high waist.', 'Multicolour'],
  ['1042328', 'wedding', 'Organza Puff-Sleeve Bridal Top', 'A sheer ivory organza cover-up with a V-neck and full puff sleeves.', 'Ivory'],
  ['1076082', 'wedding', 'Cropped Crepe Bridal Cape', 'A clean white cape in stretch crepe with a buttoned neck.', 'White'],
  ['992568', 'wedding', 'Chiffon Flutter Bridal Cape', 'A light ivory chiffon cover-up with short, floating sleeves.', 'Ivory'],
  ['1073598', 'wedding', 'Tulle Off-Shoulder Wrap', 'A soft tulle wrap with a wide neckline and button fastening.', 'Ivory'],
  ['1065268', 'wedding', 'Long Tulle Bridal Cape', 'A sheer ivory tulle cape with a scoop neck and cap sleeves.', 'Ivory'],
  ['1031216', 'wedding', 'Stretch Crepe Bridal Jacket', 'A short, open-fronted bridal jacket with half sleeves.', 'White'],
  ['1085516', 'wedding', 'Sage Lace Evening Gown', 'A floor-length V-neck gown covered in lace, with a full skirt.', 'Green'],
  ['1054280', 'wedding', 'Scarlet Off-Shoulder Gown', 'A pleated red evening gown with a sculpted neckline and a train.', 'Red'],
  ['1047796', 'wedding', 'Cornflower Tulle Tea Dress', 'A strapless tea-length dress in pleated tulle.', 'Blue'],
  ['1037620', 'wedding', 'Black Satin One-Shoulder Gown', 'A fitted satin gown with one shoulder, a front split and a sweep train.', 'Black'],
  ['1031656', 'wedding', 'Black One-Shoulder Column Dress', 'A floor-length satin sheath with an asymmetric neckline.', 'Black'],
  ['1092512', 'wedding', 'Silver Pleated One-Shoulder Gown', 'A floor-length one-shoulder gown with cascading pleats.', 'Silver'],
  ['1068196', 'lolita-fashion', 'Ivory Bow-Neck Blouse', 'A long-sleeved ivory blouse with a large ruffled bow at the neck.', 'Ivory'],
  ['999526', 'lolita-fashion', 'Burgundy Ruffle Cape Coat', 'A short burgundy coat with ruffled shoulders and full sleeves.', 'Burgundy'],
  ['1073466', 'lolita-fashion', 'Black Bow Cape with Contrast Pockets', 'A black cape with a cream bow and two contrast pockets.', 'Black'],
  ['1070580', 'lolita-fashion', 'Blue Plaid Cotton Poncho', 'A classic lolita poncho in blue plaid cotton with bows.', 'Blue'],
  ['740214', 'lolita-fashion', 'White Lace Stand-Collar Blouse', 'A long-sleeved white blouse with lace, ruffles and a stand collar.', 'White'],
  ['1073200', 'lolita-fashion', 'Pleated Peter Pan Blouse', 'An ecru blouse with half sleeves, front pleats and a ribbon bow.', 'Ivory'],
  ['1059604', 'lolita-fashion', 'Gothic Ruffle-Sleeve Blouse', 'A gothic lolita blouse with long tiered, lace-edged sleeves.', 'Black'],
  ['715864', 'lolita-fashion', 'Black Chiffon Tea-Party Dress', 'A black one-piece lolita dress with ruffles, bows and a full skirt.', 'Black'],
  ['1077832', 'shoes', 'Black Lace-Up Wedge Boots', 'Pointed lace-up ankle boots on a wedge heel.', 'Black'],
  ['994274', 'shoes', 'Burgundy Chunky Mary Janes', 'Rounded Mary Janes in burgundy with a chunky heel.', 'Burgundy'],
  ['1030544', 'shoes', 'Black Platform Mary Janes', 'Round-toe platform shoes with a wide buckled strap.', 'Black'],
  ['999464', 'shoes', 'Black Platform Ankle Boots', 'Pointed ankle boots with a platform and chunky heel.', 'Black'],
  ['1054880', 'shoes', 'Black Lace-Up Stiletto Boots', 'Suede-look ankle boots with laces and a high heel.', 'Black'],
  ['1049280', 'shoes', 'Black Pointed Stiletto Boots', 'Smooth, plain ankle boots with a pointed toe and slim heel.', 'Black'],
  ['1084896', 'shoes', 'Silver Kitten-Heel Boots', 'Slouchy metallic ankle boots with cut-outs and a kitten heel.', 'Silver'],
  ['831846', 'shoes', 'Leopard Heeled Booties', 'Pointed leopard ankle boots with a deep front dip and high heel.', 'Leopard'],
];
