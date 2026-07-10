// Odoo adapter — connects your own Odoo shop/ERP (Odoo Online or self-hosted).
//
// Uses Odoo's official external API over JSON-RPC (available since v8; API
// keys since v14 — use those, never your login password):
//   - common.authenticate            → sign in, returns the user id (uid)
//   - object.execute_kw sale.order   → confirmed sales orders
//   - object.execute_kw mail.message → order chatter (customer messages)
//   - message_post on sale.order     → replies, posted straight to the order
//   - object.execute_kw product.template → publishing products to the catalog
//     (auto-published to the website shop when the eCommerce module is there)
//
// Setup steps for the owner are in docs/SETUP-ODOO.md. Server URL, database
// and username live in config.json; the API key lives in the encrypted
// secret store only.
'use strict';

const { ChannelAdapter } = require('./base');
const config = require('../config');
const secrets = require('../secrets');

// Odoo stores datetimes as 'YYYY-MM-DD HH:MM:SS' in UTC.
function odooDate(d) {
  return d.toISOString().slice(0, 19).replace('T', ' ');
}

function odooToIso(s) {
  if (!s) return null;
  return new Date(String(s).replace(' ', 'T') + 'Z').toISOString();
}

// Odoo many2one fields come back as [id, "Display Name"] (or false when empty).
function m2oName(v) {
  return Array.isArray(v) ? String(v[1] ?? '') : '';
}

function m2oId(v) {
  return Array.isArray(v) ? v[0] : (typeof v === 'number' ? v : null);
}

// Chatter bodies are HTML; the inbox wants plain text.
function htmlToText(html) {
  return String(html || '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(p|div|li|tr|h[1-6])>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function escapeHtml(s) {
  return String(s).replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&#39;', '"': '&quot;' }[c]));
}

function normalizeUrl(raw) {
  let s = String(raw || '').trim().replace(/\/+$/, '');
  if (!s) return '';
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  try { new URL(s); } catch { throw new Error(`'${raw}' is not a valid server URL. It should look like https://mycompany.odoo.com`); }
  return s;
}

// sale.order record (+ its lines) → the normalized Order shape from base.js.
function mapOrder(o, lines = []) {
  const qty = lines.reduce((n, l) => n + (l.product_uom_qty || 1), 0) || 1;
  return {
    externalId: String(o.id),
    buyer: m2oName(o.partner_id),
    itemSummary: lines.map(l => l.name).filter(Boolean).join(', ') || o.name || 'Odoo order',
    quantity: Math.round(qty),
    totalCents: Math.round((o.amount_total || 0) * 100),
    currency: m2oName(o.currency_id) || config.load().currency,
    orderDate: odooToIso(o.date_order),
    shipBy: o.commitment_date ? odooToIso(o.commitment_date) : null,
    meta: { state: o.state, reference: o.name }
  };
}

class OdooAdapter extends ChannelAdapter {
  constructor() {
    super();
    this.id = 'odoo';
    this.displayName = 'Odoo';
    this.kind = 'api';
    this.capabilities = { connect: true, messages: true, orders: true, publish: true, reply: true };
    this._status = null;       // { ts, value } — cached so channel-health checks don't hammer the server
    this._myPartnerId = null;  // partner id of the connected user, for in/out message direction
  }

  cfg() { return config.load().channels.odoo; }

  // ---------- JSON-RPC plumbing ----------

  async rpcCall(service, method, args, baseUrl) {
    const url = baseUrl || this.cfg().url;
    if (!url) throw new Error('Odoo is not configured yet — open Channels and connect.');
    const res = await fetch(url + '/jsonrpc', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', method: 'call', params: { service, method, args }, id: Date.now() })
    });
    if (!res.ok) throw new Error(`Odoo server returned ${res.status} — check the server URL.`);
    const body = await res.json().catch(() => { throw new Error('Odoo returned a non-JSON response — is the URL pointing at an Odoo server?'); });
    if (body.error) {
      const e = body.error;
      throw new Error(`Odoo: ${e.data?.message || e.message || 'unknown error'}`.trim().split('\n')[0]);
    }
    return body.result;
  }

  async execute(model, method, args = [], kwargs = {}) {
    const c = this.cfg();
    const key = secrets.get('odoo.api_key');
    if (!key || !c.uid) throw new Error('Not connected to Odoo — open Channels and connect first.');
    return this.rpcCall('object', 'execute_kw', [c.db, c.uid, key, model, method, args, kwargs]);
  }

  // ---------- Connect ----------

  async getStatus() {
    const c = this.cfg();
    if (!c.url || !c.db || !secrets.has('odoo.api_key')) {
      return { status: 'not_connected', detail: 'Enter your Odoo server URL, database, login and API key to connect (see docs/SETUP-ODOO.md).' };
    }
    if (this._status && Date.now() - this._status.ts < 5 * 60_000) return this._status.value;
    let value;
    try {
      const uid = await this.rpcCall('common', 'authenticate', [c.db, c.username, secrets.get('odoo.api_key'), {}]);
      value = uid
        ? { status: 'connected', detail: `Signed in to '${c.db}' at ${new URL(c.url).host} as ${c.username}` }
        : { status: 'expired', detail: 'Odoo rejected the API key. Create a fresh one (Odoo → My Profile → Account Security) and reconnect.' };
    } catch (e) {
      value = { status: 'error', detail: `Can't reach Odoo: ${e.message}` };
    }
    this._status = { ts: Date.now(), value };
    return value;
  }

  async beginConnect() {
    return {
      fields: [
        { key: 'url', label: 'Server URL (e.g. https://mycompany.odoo.com)' },
        { key: 'db', label: 'Database name' },
        { key: 'username', label: 'Login email' },
        { key: 'apiKey', label: 'API key', secret: true }
      ],
      instructions: 'Works with Odoo Online or self-hosted (v14+). In Odoo, create an API key under My Profile → Account Security → New API Key — never use your login password. Step-by-step guide: docs/SETUP-ODOO.md. The key is stored encrypted on this PC.'
    };
  }

  async completeConnect(params = {}) {
    const dbName = String(params.db || '').trim();
    const username = String(params.username || '').trim();
    const apiKey = String(params.apiKey || '').trim();
    if (!String(params.url || '').trim() || !dbName || !username || !apiKey) {
      throw new Error('Fill in all four fields: server URL, database, login email, and API key.');
    }
    const url = normalizeUrl(params.url);
    const uid = await this.rpcCall('common', 'authenticate', [dbName, username, apiKey, {}], url);
    if (!uid) throw new Error('Odoo rejected the sign-in. Check the database name, login email, and API key.');
    secrets.set('odoo.api_key', apiKey);
    config.save({ channels: { odoo: { url, db: dbName, username, uid } } });
    this._status = null;
    this._myPartnerId = null;
    return { status: 'connected' };
  }

  async disconnect() {
    secrets.remove('odoo.api_key');
    config.save({ channels: { odoo: { uid: 0 } } });
    this._status = null;
    this._myPartnerId = null;
  }

  // ---------- Messages (sale.order chatter) ----------

  async myPartnerId() {
    if (this._myPartnerId) return this._myPartnerId;
    const [me] = await this.execute('res.users', 'read', [[this.cfg().uid]], { fields: ['partner_id'] });
    this._myPartnerId = m2oId(me?.partner_id);
    return this._myPartnerId;
  }

  async syncMessages() {
    const since = odooDate(new Date(Date.now() - 30 * 86400_000));
    const msgs = await this.execute('mail.message', 'search_read', [[
      ['model', '=', 'sale.order'],
      ['message_type', 'in', ['comment', 'email']],
      ['date', '>=', since]
    ]], { fields: ['res_id', 'author_id', 'email_from', 'body', 'date', 'subject'], limit: 200, order: 'date asc' });
    if (!msgs.length) return [];

    const orderIds = [...new Set(msgs.map(m => m.res_id))];
    const orders = await this.execute('sale.order', 'read', [orderIds], { fields: ['name', 'partner_id'] });
    const byId = new Map(orders.map(o => [o.id, o]));
    const mine = await this.myPartnerId().catch(() => null);

    const threads = new Map();
    for (const m of msgs) {
      const so = byId.get(m.res_id);
      if (!so) continue;
      // Skip our own messages — replies sent from here are already recorded locally.
      if (mine && m2oId(m.author_id) === mine) continue;
      const body = htmlToText(m.body) || String(m.subject || '');
      if (!body) continue;
      const key = `so-${m.res_id}`;
      if (!threads.has(key)) {
        threads.set(key, {
          externalThreadId: key,
          subject: `Order ${so.name}`,
          counterpart: m2oName(so.partner_id),
          listingRef: '',
          orderRef: String(so.name || ''),
          messages: []
        });
      }
      threads.get(key).messages.push({
        externalId: String(m.id),
        direction: 'in',
        sender: m2oName(m.author_id) || m.email_from || 'Customer',
        body,
        sentAt: odooToIso(m.date)
      });
    }
    return [...threads.values()];
  }

  async sendReply(thread, body) {
    const m = /^so-(\d+)$/.exec(thread.external_thread_id || '');
    if (!m) throw new Error("This thread isn't tied to an Odoo order, so it can't be replied to from here.");
    await this.execute('sale.order', 'message_post', [[Number(m[1])]], {
      body: escapeHtml(body).replace(/\n/g, '<br>'),
      message_type: 'comment',
      subtype_xmlid: 'mail.mt_comment'
    });
    return { sent: true };
  }

  // ---------- Orders (sale.order) ----------

  async syncOrders() {
    const since = odooDate(new Date(Date.now() - 60 * 86400_000));
    const orders = await this.execute('sale.order', 'search_read',
      [[['state', 'in', ['sale', 'done']], ['date_order', '>=', since]]],
      { fields: ['name', 'partner_id', 'amount_total', 'currency_id', 'date_order', 'commitment_date', 'state'], limit: 200, order: 'date_order desc' });
    if (!orders.length) return [];

    const lines = await this.execute('sale.order.line', 'search_read',
      [[['order_id', 'in', orders.map(o => o.id)], ['display_type', '=', false]]],
      { fields: ['order_id', 'name', 'product_uom_qty'] });
    const byOrder = new Map();
    for (const l of lines) {
      const oid = m2oId(l.order_id);
      if (!byOrder.has(oid)) byOrder.set(oid, []);
      byOrder.get(oid).push(l);
    }
    return orders.map(o => mapOrder(o, byOrder.get(o.id) || []));
  }

  // ---------- Publishing (product.template) ----------

  async publishListing(product, rendered) {
    const sku = product.sku || `WOOD-${product.id}`;
    const vals = {
      name: rendered.title,
      description_sale: rendered.description,
      list_price: (product.price_cents || 0) / 100,
      standard_price: (product.cost_cents || 0) / 100,
      default_code: sku
    };
    // Republishing the same SKU updates the existing product instead of duplicating it.
    const existing = await this.execute('product.template', 'search', [[['default_code', '=', sku]]], { limit: 1 });
    let id;
    if (existing.length) {
      id = existing[0];
      await this.execute('product.template', 'write', [[id], vals]);
    } else {
      id = await this.execute('product.template', 'create', [vals]);
    }
    // Show it on the website shop when the eCommerce module is installed;
    // without it the field doesn't exist and this write is safely skipped.
    await this.execute('product.template', 'write', [[id], { is_published: true }]).catch(() => {});
    return { externalId: String(id) };
  }
}

module.exports = { OdooAdapter, _test: { htmlToText, mapOrder, odooToIso, normalizeUrl } };
