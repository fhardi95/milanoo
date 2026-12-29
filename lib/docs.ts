import type { ShippingSettings, StoreSettings } from '@/generated/prisma/client';
import { formatMoney } from './money';

type Doc = { title: string; description: string; legal?: boolean; body: (s: StoreSettings, shipping: ShippingSettings[]) => string };

const confirm = (what: string) => `[Business owner to confirm: ${what}]`;
const seller = (s: StoreSettings) => `${s.legalName || confirm('legal name of the business')}${s.companyNumber ? `, company number ${s.companyNumber}` : ''}, ${s.address ? s.address.replace(/\s*\n\s*/g, ', ') : confirm('geographic address')}`;
const contact = (s: StoreSettings) => (s.supportEmail ? `email ${s.supportEmail} or use the [contact form](/contact)` : 'use the [contact form](/contact)');
const days = (s: StoreSettings) => Math.max(14, s.returnDays);
const postage = (s: StoreSettings) => s.returnPostage || confirm('who pays return postage and where returns are sent');
const rates = (list: ShippingSettings[]) =>
  list.length
    ? list.map((m) => `- **${m.name}**: ${formatMoney(m.price)}${m.freeOver !== null ? `, free when you spend ${formatMoney(m.freeOver)} or more` : ''}. Estimated ${m.minDays} to ${m.maxDays} working days. Delivers to: ${m.countries.join(', ')}.`).join('\n')
    : confirm('delivery options, prices and times. None are active yet, so orders cannot be placed');

const cancelRights = (s: StoreSettings) => `## Changing your mind
You can cancel for any reason from the moment you order until ${days(s)} days after the day you receive the goods. If your order arrives in several parcels, the period runs from the last one. Tell us clearly that you want to cancel: ${contact(s)}. You can use the wording at the bottom of this page, but you don't have to.

Then send the goods back within 14 days of telling us.

## Your refund
We refund what you paid for the goods, plus our cheapest standard delivery charge if you return the whole order. We pay it to your original payment method within 14 days of getting the goods back, or of you giving us proof that you sent them. We may reduce the refund if an item has lost value because it was handled more than needed to check it, for example worn outside.

## Return postage
${postage(s)}

## What can't be returned
Items made to your own measurements or personalised for you, and sealed goods that aren't suitable for return for hygiene reasons once unsealed. This doesn't affect your rights if something is faulty.

## Faulty, damaged or wrong items
Under the Consumer Rights Act 2015, goods must be as described, fit for purpose and of satisfactory quality. If they aren't:

- within 30 days of receiving them, you can reject them for a full refund;
- after that, you can ask for a repair or replacement, and if that doesn't put it right, a price reduction or a refund.

We pay the return postage for faulty items.

## Cancellation wording you can use
> I give notice that I cancel my contract for the sale of the following goods: [items]. Order number: [number]. Ordered on / received on: [dates]. Name: [name]. Address: [address]. Date: [date].`;

export const DOCS: Record<string, Doc> = {
  about: {
    title: 'About us', description: 'A small wardrobe for occasions.',
    body: () => `Tavirae sells clothes for the days you remember: weddings, winter evenings, dances, tea parties and the walk to all of them.

The shop never holds more than fifty pieces at a time. That limit is deliberate. It means each coat, dress and boot has to earn its place, and you can see the whole collection in a few minutes.

## What you'll find
Full-length and faux fur coats, dresses with a 1950s line, evening and bridal pieces, lolita fashion, and shoes to finish them.

## What we promise about our pages
We don't publish invented reviews, countdown timers or "was" prices we never charged. If a page says a piece is in stock, it is in stock.

[See all pieces](/shop) or [get in touch](/contact).`,
  },
  support: {
    title: 'Customer support', description: 'Where to go for help with an order.',
    body: (s) => `## Quick answers
- [Track an order](/track-order)
- [Shipping and delivery](/shipping)
- [Returns and refunds](/returns)
- [Size guide](/size-guide)
- [Payment information](/payment-information)
- [Frequently asked questions](/faq)

## Talk to us
For anything else, ${contact(s)}${s.supportPhone ? ` or call ${s.supportPhone}` : ''}. Have your order number ready if you have one.

## If we get something wrong
Tell us what happened and how you'd like it put right. If you're unhappy with our answer, Citizens Advice can explain your options.`,
  },
  faq: {
    title: 'Frequently asked questions', description: 'Short answers about ordering, delivery and returns.',
    body: (s) => `### Do I need an account?
No. You can check out as a guest. An account lets you see past orders, save addresses and keep a wishlist.

### How can I pay?
By credit or debit card, and by Apple Pay or Google Pay where your device supports them. [More about payment](/payment-information).

### When am I charged?
When you confirm payment on Stripe's page. We hold your items for about 30 minutes while you pay.

### How long does delivery take?
Each delivery option shows its estimate at checkout. See [shipping and delivery](/shipping).

### Can I change or cancel an order?
Contact us as soon as you can. If it hasn't been dispatched we'll do our best to change it. You also have a [legal right to cancel](/returns).

### How long do I have to return something?
${days(s)} days from the day you receive it to tell us, then 14 days to send it back.

### Which size should I order?
Measure yourself first using the [size guide](/size-guide), then compare with the details on the product page.

### Why is a piece no longer listed?
We keep the collection to fifty pieces, so some leave as others arrive.`,
  },
  shipping: {
    title: 'Shipping and delivery', description: 'Delivery options, costs and what to do if a parcel goes missing.',
    body: (_s, m) => `## Options and prices
${rates(m)}

You see the exact delivery cost before you pay.

## After you order
We email you when your order is dispatched, with a tracking number if the service has one. You can also [track your order](/track-order) here.

## If something goes wrong
If your parcel is late, lost or damaged, [tell us](/contact). The goods are our responsibility until they reach you.`,
  },
  returns: { title: 'Returns and refunds', description: 'How to send something back and when you get your money.', body: cancelRights },
  'payment-information': {
    title: 'Payment information', description: 'How you can pay and how your card details are protected.',
    body: (s) => `## Ways to pay
Credit and debit cards, plus Apple Pay and Google Pay on devices that support them. All prices are in pounds sterling${s.vatNumber ? ' and include VAT' : ''}.

## Security
Payment happens on a page run by Stripe, our payment provider. Your card number goes straight to Stripe. We never see or store it. Your bank may ask you to approve the payment.

## If a payment fails
You haven't been charged. Check the details, try another card, or ask your bank. A pending amount from a failed attempt normally disappears by itself.

## Discount codes
Enter one code at checkout, before you pay.`,
  },
  'size-guide': {
    title: 'Size guide', description: 'Take four measurements once and use them for every piece.',
    body: () => `Use a soft tape measure over light clothing. Keep the tape level and close to the body without pulling it tight. Ask someone to help with your back and height if you can.

## Body measurements
- **Bust or chest:** around the fullest part, under your arms.
- **Waist:** around the narrowest part, usually just above the navel.
- **Hips:** around the fullest part, feet together.
- **Height:** barefoot, standing against a wall.

## Coats
Measure over the thickest layer you'll wear underneath. For full-length styles, also measure from the base of your neck to where you'd like the hem to fall.

## Full-skirted dresses
The waist matters most, because the skirt hides the hips. If you plan to wear a petticoat, allow for its waistband.

## Shoes and boots
Stand on a sheet of paper in the socks you'll wear, mark the heel and longest toe, and measure between them. Do both feet, late in the day, and use the longer one. For boots, measure around the widest part of your calf too.

## Between two sizes?
Choose the larger one for coats and boots. It's easier to take a garment in than to let it out.

Sizing differs between makers, so compare your measurements with the details on each product page. If you're unsure, [ask us](/contact) before ordering.`,
  },
  'privacy-policy': {
    title: 'Privacy policy', description: 'What personal data we collect, why, and the rights you have over it.', legal: true,
    body: (s) => `## Who we are
The controller of your data is ${seller(s)}. For privacy questions, ${contact(s)}. ICO registration: ${confirm('ICO registration number, or that the business is exempt')}.

## What we use and why
- **Orders:** your name, email, delivery address and what you bought. We need this to carry out our contract with you.
- **Payments:** Stripe processes your card details. We receive the payment result, not the card number. Basis: contract.
- **Accounts:** your name, email, a protected form of your password, addresses and wishlist. Basis: contract.
- **Messages:** what you send through the contact form. Basis: our legitimate interest in answering you.
- **Security:** your IP address and sign-in records, to prevent abuse. Basis: our legitimate interest in keeping the shop safe.
- **Tax records:** order records we must keep by law. Basis: legal obligation.
- **Analytics and marketing cookies:** only if you agree. Basis: consent, which you can [withdraw at any time](/cookie-preferences).

## Who we share it with
Stripe (payments), Resend (email), Vercel (website hosting), our database host ${confirm('name of database provider')}, delivery companies and suppliers who send your order ${confirm('names or categories')}, and, if you consent, Google and Meta. We don't sell your data.

Some of these companies process data outside the UK. Where they do, we rely on UK adequacy regulations or approved contract terms. ${confirm('transfer safeguards for each provider')}

## How long we keep it
Order records: normally six years after the end of the tax year, for tax purposes. Account data: until you close the account. Messages: ${confirm('retention period for messages')}.

## Your rights
You can ask for a copy of your data, have it corrected or deleted, restrict or object to its use, and receive it in a portable format. Asking is free and we reply within one month.

## Complaints
If you're unhappy with how we use your data, tell us first and we'll acknowledge your complaint within 30 days. You can also complain to the Information Commissioner's Office at [ico.org.uk](https://ico.org.uk/make-a-complaint/).`,
  },
  'cookie-policy': {
    title: 'Cookie policy', description: 'The cookies and similar storage this site uses.', legal: true,
    body: () => `We follow the UK GDPR and the Privacy and Electronic Communications Regulations (PECR). Nothing non-essential loads until you say yes.

## Essential
- **better-auth.session_token** keeps you signed in. Lasts up to 7 days.
- **tavirae_consent** remembers your cookie choice. Lasts 6 months.
- **tavirae_bag** (local storage) remembers your bag on this device until you clear it.
- **tavirae_checkout** (session storage) prevents duplicate orders. Cleared when you close the tab.

Stripe sets its own cookies on its payment page, for security and fraud prevention.

## Analytics, only with your consent
- **_ga** and **_ga_*** from Google Analytics tell us which pages are used. They last up to 2 years.

## Marketing, only with your consent
- **_fbp** from Meta measures our adverts. It lasts up to 3 months.

## Changing your mind
Open [cookie preferences](/cookie-preferences) from the footer of any page. When you withdraw consent we delete the cookies we can reach and stop loading those tools.`,
  },
  terms: {
    title: 'Terms and conditions', description: 'The rules for using this website.', legal: true,
    body: (s) => `This website is run by ${seller(s)}. By using it you accept these terms. Buying from us is covered by the [terms of sale](/terms-of-sale).

## Using the site
Use the site lawfully. Don't try to break its security, overload it, or copy it in bulk. Keep your password private and tell us if you think someone else has used your account.

## Content
Text, design and images belong to us or are used with permission. You may view and print pages for personal use.

## Accuracy
We take care over what we publish, but colours can look different on different screens. If we find a mistake we correct it.

## Our responsibility
Nothing here limits our liability for death or injury caused by negligence, for fraud, or for anything else the law doesn't allow us to limit. Nothing here reduces your rights as a consumer.

## Law
These terms are governed by the law of ${confirm('England and Wales, Scotland or Northern Ireland')}. If you live elsewhere in the UK, you can also bring a claim in your local courts.`,
  },
  'terms-of-sale': {
    title: 'Terms of sale', description: 'The contract between you and us when you place an order.', legal: true,
    body: (s, m) => `## Who you are buying from
${seller(s)}${s.vatNumber ? `. VAT number ${s.vatNumber}` : ''}. To reach us, ${contact(s)}.

## Your order
Your order is an offer to buy. The contract starts when we email you to confirm it. If we can't supply an item, we'll tell you and refund it in full.

## Prices
Prices are in pounds sterling and include any taxes that apply. Delivery is added at checkout and shown before you pay. If a price was obviously wrong, we'll contact you before going ahead.

## Payment
You pay by card through Stripe when you order.

## Delivery
${rates(m)}

Unless we agree otherwise, we deliver within 30 days. If we miss that, you may be able to cancel for a full refund. Goods are at our risk until you receive them.

## Cancelling and returns
You can cancel within ${days(s)} days of receiving your goods. See the [refund policy](/refund-policy), which is part of these terms.

## Faulty goods
You have legal rights if goods are faulty or not as described. These terms don't affect them.

## Complaints and law
Please [contact us](/contact) first. The contract is governed by the law of ${confirm('England and Wales, Scotland or Northern Ireland')}, and you keep the protections of the UK nation where you live.`,
  },
  'refund-policy': { title: 'Refund policy', description: 'Your right to cancel, and what happens when something is wrong.', legal: true, body: cancelRights },
  'shipping-policy': {
    title: 'Shipping policy', description: 'The terms that apply to delivery.', legal: true,
    body: (_s, m) => `## Where we deliver, and prices
${rates(m)}

## Timing
Times are estimates in working days from dispatch. Dispatch time: ${confirm('how long orders take to leave')}. If we haven't agreed another date, we deliver within 30 days of your order.

## Customs
${confirm('whether goods are sent from outside the UK, and who pays any import VAT, duty or handling fee')}

## Risk
Goods are our responsibility until they reach you, or someone you chose to receive them.

## Missed deliveries
The carrier will leave instructions. If a parcel comes back to us undelivered, we'll contact you to arrange redelivery or a refund.`,
  },
  accessibility: {
    title: 'Accessibility statement', description: 'How accessible this site is, and how to tell us about a problem.', legal: true,
    body: (s) => `We want everyone to be able to shop here. We aim to meet the Web Content Accessibility Guidelines (WCAG) 2.2 at level AA.

## What we've done
- Every page can be used with a keyboard, with a visible focus outline.
- Text and controls are designed for good contrast and can be enlarged.
- Images of products have text descriptions, and forms have labels.
- Animation is reduced if your device asks for it.

## What we don't know yet
The site hasn't had an independent accessibility audit, so we don't claim full compliance. The payment page is run by Stripe.

## Tell us about a problem
If something doesn't work for you, ${contact(s)}. Tell us the page and what you use to browse, and we'll help you complete your order another way if needed.`,
  },
};
