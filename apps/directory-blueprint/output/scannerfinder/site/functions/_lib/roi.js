// The device comparison emailed after the ROI calculator form. Same maths as src/pages/tools/roi-calculator.astro.
// Nothing the visitor typed goes in as text: only numbers, and a device name from our own list.
import DEVICES from '../_data/roi-devices.json';
import { esc } from './util.js';
import { mailHtml } from './mail.js';

const URL_ROI = 'https://scannerfinder.com/tools/roi-calculator/';
const num = (v, dflt, max = 1e6) => { const n = parseFloat(v); return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : dflt; };
const usd = (v) => (v < 0 ? '−$' : '$') + Math.abs(Math.round(v)).toLocaleString('en-US');

export function compare(d) {
  const session = num(d.session_price, 0), margin = num(d.product_margin, 0), other = num(d.other_costs, 0);
  const week = num(d.sessions_per_week, 0, 500), weeks = Math.min(52, num(d.weeks_per_year, 46) || 46);
  const income = week * weeks / 12 * (session + margin);
  const rows = DEVICES.filter((x) => x.k !== 'Custom' || d.device === 'Custom').map((x) => {
    const mine = x.k === d.device;
    const price = mine ? num(d.device_price, x.price) : x.price;
    const train = mine ? num(d.training, x.train) : x.train;
    const monthly = mine ? num(d.monthly_fee, x.monthly) : x.monthly;
    const changed = price !== x.price || train !== x.train || monthly !== x.monthly;
    const upfront = price + train, net = income - monthly - other;
    const months = net > 0 ? upfront / net : Infinity;
    return {
      name: x.k === 'Custom' ? 'Your device' : x.k, mine, monthly, upfront, net, months, year1: upfront + monthly * 12,
      src: mine && (changed || x.k === 'Custom') ? 'With the costs you entered.' : x.src,
      payback: months === Infinity ? 'Never' : upfront === 0 ? 'Day one' : months < 1 ? '< 1 month' : `${months.toFixed(1)} months`,
    };
  });
  const priced = session > 0;
  rows.sort((a, b) => (priced && a.months !== b.months ? a.months - b.months : a.year1 - b.year1));
  return { rows, priced, session, week, weeks, margin, other };
}

export function comparisonMail(d) {
  const c = compare(d);
  const basis = c.priced
    ? `These numbers use what you entered: ${usd(c.session)} per session, ${c.week} ${c.week === 1 ? 'session' : 'sessions'} a week, ${c.weeks} weeks a year`
      + `${c.margin ? `, ${usd(c.margin)} product profit per session` : ''}${c.other ? `, ${usd(c.other)} other costs a month` : ''}. Fastest payback first.`
    : 'You did not enter a session price, so this table shows costs only, cheapest first year first. Add your price in the calculator to see the payback.';
  const last = c.priced ? 'Pays for itself in' : 'First-year cost';
  const val = (r) => (c.priced ? r.payback : usd(r.year1));
  const intro = 'Here is the comparison you asked for on ScannerFinder.';
  const caveat = 'Prices are public list, reseller or marketplace prices from October 2026, in US dollars. Most manufacturers sell by quote only, so check the figure with them before you decide.';
  const legal = 'These devices are wellness tools. They are not validated to diagnose, treat or cure any medical condition. This is not medical or financial advice.';
  const reply = 'Got a quote that differs from these prices? Reply and tell us.';

  const th = (t, a) => `<th align="${a}" style="padding:8px 6px;border-bottom:2px solid #1f2937;font-size:13px;vertical-align:bottom">${t}</th>`;
  const td = (t, bg) => `<td align="right" style="padding:10px 6px;border-bottom:1px solid #e5e7eb;vertical-align:top${bg}">${t}</td>`;
  const table = `<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin:0 0 18px;font-size:14px;line-height:1.4"><tr>${th('Device', 'left')}${th('Upfront', 'right')}${th('Per month', 'right')}${th(last, 'right')}</tr>${c.rows.map((r) => {
    const bg = r.mine ? ';background:#f0fdfa' : '';
    return `<tr><td style="padding:10px 6px;border-bottom:1px solid #e5e7eb;vertical-align:top${bg}"><b>${esc(r.name)}</b>${r.mine ? ' (your pick)' : ''}<br><span style="color:#6b7280;font-size:12px">${esc(r.src)}</span></td>${td(usd(r.upfront), bg)}${td(usd(r.monthly), bg)}${td(`<b>${val(r)}</b>`, bg)}</tr>`;
  }).join('')}</table>`;

  return {
    subject: `Your scanner comparison: ${c.rows.length} devices side by side`,
    text: [intro, basis, ...c.rows.map((r) => `${r.name}${r.mine ? ' (your pick)' : ''}\nUpfront: ${usd(r.upfront)} | Per month: ${usd(r.monthly)} | ${last}: ${val(r)}\n${r.src}`),
      'Upfront is the device plus training.', caveat, reply, `Change the numbers: ${URL_ROI}`, legal, 'ScannerFinder.com'].join('\n\n'),
    html: mailHtml([intro, esc(basis), table, 'Upfront is the device plus training.', caveat, reply, `<span style="color:#6b7280;font-size:13px">${legal}</span>`], { href: URL_ROI, label: 'Change the numbers' }),
  };
}
