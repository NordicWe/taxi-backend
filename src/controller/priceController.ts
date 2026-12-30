import { Request, Response, NextFunction } from 'express';
import { PriceSetting, type Prices } from '../model/PriceSetting';

// Used until the admin saves prices for the first time
const DEFAULT_PRICES: Prices = {
  standard: 595,
  large: 1095,
  childSeat: 150,
  routes: [
    { to: 'Arlanda flygplats (ARN)', price: 595 },
    { to: 'Bromma flygplats (BMA)', price: 965 },
    { to: 'Skavsta flygplats (NYO)', price: 2280 },
    { to: 'Västerås flygplats (VST)', price: 1045 },
    { to: 'Cityterminalen Centralstation', price: 1005 },
    { to: 'Arlanda Express Tåget', price: 990 },
    { to: 'Älvsjö Mässan', price: 1095 },
    { to: 'Kista Mässan', price: 875 },
    { to: 'Globen', price: 1120 },
    { to: 'Enköping', price: 700 },
    { to: 'Uppsala (inom stad)', price: 110 },
    { to: 'Viking Line', price: 1035 },
    { to: 'Silja Line', price: 1005 },
    { to: 'Birka Cruises', price: 1035 },
  ],
};

let tableReady: Promise<unknown> | null = null;
function ensureTable() {
  tableReady ??= PriceSetting.sync().catch((err) => {
    tableReady = null; // retry on the next request
    throw err;
  });
  return tableReady;
}

const isPrice = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 100000;

// Returns a clean copy of the body, or null if anything is invalid
function parsePrices(body: unknown): Prices | null {
  const { standard, large, childSeat, routes } = (body ?? {}) as Record<string, unknown>;
  if (!isPrice(standard) || !isPrice(large) || !isPrice(childSeat)) return null;
  if (!Array.isArray(routes) || routes.length > 100) return null;

  const clean: Prices['routes'] = [];
  for (const row of routes) {
    const to = typeof row?.to === 'string' ? row.to.trim() : '';
    if (!to || to.length > 80 || !isPrice(row.price)) return null;
    clean.push({ to, price: row.price });
  }
  return { standard, large, childSeat, routes: clean };
}

// GET /api/prices  (public)
export const getPrices = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    await ensureTable();
    const row = await PriceSetting.findByPk(1);
    res.json({ success: true, data: row?.data ?? DEFAULT_PRICES });
  } catch (err) {
    next(err);
  }
};

// PUT /api/prices  (admin)
export const updatePrices = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const prices = parsePrices(req.body);
    if (!prices) {
      res.status(400).json({ success: false, message: 'Invalid prices: use whole numbers 0–100000 and give every destination a name' });
      return;
    }

    await ensureTable();
    await PriceSetting.upsert({ id: 1, data: prices });
    res.json({ success: true, data: prices });
  } catch (err) {
    next(err);
  }
};
