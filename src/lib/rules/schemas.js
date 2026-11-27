import { z } from 'zod';

const trimmed = (min, max) => z.string().trim().min(min).max(max);

export const ContactSchema = z
  .object({
    name: trimmed(1, 60),
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
    landmark: trimmed(1, 120),
    addressLine: z.string().trim().max(200),
  })
  .strict(); // no phone, no email — ever

export const PlaceOrderSchema = z
  .object({
    clientOrderId: z.string().uuid(),
    items: z
      .array(
        z
          .object({
            productId: z.string().min(1),
            qty: z.number().int().min(1).max(50),
            expectedPricePaise: z.number().int().min(0),
          })
          .strict(),
      )
      .min(1)
      .max(30)
      .refine((items) => new Set(items.map((i) => i.productId)).size === items.length, 'duplicate product'),
    payment: z.enum(['upi', 'cod']),
    contact: ContactSchema,
  })
  .strict();

export const QUICK_MESSAGES = ['on_my_way', 'at_gate', 'cant_find'];
export const UNITS = ['dozen', 'half_dozen', 'piece', 'litre', 'half_litre', 'kg', 'half_kg', 'jar_500ml', 'jar_1l'];

export const ProductInputSchema = z.object({
  categoryId: z.string().min(1),
  name: z.object({ en: trimmed(1, 60), kn: z.string().trim().max(60).optional(), hi: z.string().trim().max(60).optional() }),
  description: z.string().trim().max(240).optional(),
  unit: z.enum(UNITS),
  price: z.number().int().min(100),
  compareAtPrice: z.number().int().min(0).optional(),
  stock: z.number().int().min(0).max(9999),
  source: z.string().trim().max(60).optional(),
  imageId: z.string().optional(),
  art: z.string().optional(),
  active: z.boolean(),
});

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const SettingsSchema = z
  .object({
    shopName: trimmed(1, 40),
    upiId: z.string().trim().regex(/^[\w.-]{2,}@[a-zA-Z]{2,}$/, 'UPI ID looks like name@bank'),
    upiPayeeName: trimmed(1, 40),
    shopPhone: z.string().trim().regex(/^\+?\d{10,13}$/),
    fssaiNumber: z.string().trim().regex(/^(\d{14})?$/),
    base: z.object({ lat: z.number(), lng: z.number() }),
    orderingOpen: z.boolean(),
    openFrom: hhmm,
    cutoff: hhmm,
    rules: z.object({
      nearKm: z.number().positive(),
      nearMinPaise: z.number().int().min(0),
      maxKm: z.number().positive(),
      farMinPaise: z.number().int().min(0),
      roadFactor: z.number().min(1).max(2),
    }),
    adminPin: z.string().regex(/^\d{4,6}$/),
  })
  .refine((s) => s.openFrom < s.cutoff, { message: 'Opening time must be before the cut-off', path: ['cutoff'] })
  .refine((s) => s.rules.nearKm < s.rules.maxKm, { message: 'Near zone must be smaller than the max distance', path: ['rules', 'nearKm'] });
