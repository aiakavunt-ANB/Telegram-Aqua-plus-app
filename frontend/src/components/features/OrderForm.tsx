'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useI18n } from '@/hooks/useI18n';
import { useCart } from '@/hooks/useCart';
import { useTelegram, useMainButton } from '@/hooks/useTelegram';
import { useAppStore } from '@/store/appStore';
import { useToast } from '@/components/ui/Toast';
import { Input, Select, Textarea } from '@/components/ui/Field';
import { Button, StickyActionBar } from '@/components/ui/Button';
import { api, ApiError, getInitData } from '@/lib/api';
import { tr } from '@/lib/i18n';
import { dateInputValue, formatPhone, isValidPhone, priceLabel, PHONE_CC, phonePlaceholder } from '@/lib/utils';
import type { Lang, Localized, OrderType } from '@/lib/types';

export type OrderFormItems = { kind: 'product' | 'service'; id: number; quantity: number }[];

type Errors = Partial<Record<'name' | 'phone' | 'region' | 'address', string>>;

/**
 * Buyurtma / ariza formasi.
 * `type`:
 *   product      — savatdagi mahsulotlar (manzil majburiy)
 *   service      — xizmat buyurtmasi (manzil majburiy)
 *   consultation — bepul konsultatsiya (faqat ism + telefon)
 */
export function OrderForm({
  type,
  items,
  total,
  onSuccess,
}: {
  type: OrderType;
  items: OrderFormItems;
  total: number;
  onSuccess: (orderNumber: number) => void;
}) {
  const router = useRouter();
  const { lang, t } = useI18n();
  const { haptic, showAlert } = useTelegram();
  const toast = useToast();
  const user = useAppStore((s) => s.user);
  const settings = useAppStore((s) => s.settings);
  const { clear } = useCart();

  const needsAddress = type !== 'consultation';

  const [form, setForm] = useState({
    name: user?.firstName ? [user.firstName, user.lastName].filter(Boolean).join(' ') : '',
    phone: user?.phone || `+${PHONE_CC} `,
    region: '',
    district: '',
    address: '',
    preferredDate: '',
    preferredTime: '',
    comment: '',
  });
  const [errors, setErrors] = useState<Errors>({});
  const [submitting, setSubmitting] = useState(false);
  /*
   * Buyurtma serverga yetib borgandan keyin tugma "Buyurtma yuborildi"
   * ga aylanadi va qayta bosilmaydi. Muvaffaqiyat ekraniga o'tishdan
   * oldin qisqa pauza bor: busiz mijoz tugmaning o'zgarganini
   * umuman ko'rmaydi, ekran bir zumda almashib ketadi.
   */
  const [sent, setSent] = useState(false);

  const regions = useMemo(() => {
    const list = (settings['order.regions'] as Localized[] | undefined) || [];
    return list.map((r) => ({ value: tr(r, 'uz'), label: tr(r, lang as Lang) }));
  }, [settings, lang]);

  const set = (key: keyof typeof form, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key as keyof Errors]) setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = (): boolean => {
    const next: Errors = {};
    if (form.name.trim().length < 2) next.name = t.invalidName;
    if (!isValidPhone(form.phone)) next.phone = t.invalidPhone;
    if (needsAddress) {
      if (!form.region) next.region = t.selectRegion;
      if (form.address.trim().length < 4) next.address = t.enterAddress;
    }
    setErrors(next);
    if (Object.keys(next).length) {
      haptic('error');
      // Birinchi xato maydoniga o'tamiz
      const first = document.querySelector<HTMLElement>('[data-error="true"]');
      first?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    if (submitting || sent) return;
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await api.createOrder({
        type,
        language: lang as Lang,
        customer: {
          name: form.name.trim(),
          phone: form.phone.trim(),
          region: form.region,
          district: form.district.trim(),
          address: form.address.trim(),
          preferredDate: form.preferredDate,
          preferredTime: form.preferredTime,
          comment: form.comment.trim(),
        },
        items,
      });

      haptic('success');
      setSent(true);
      if (type === 'product') clear();
      // Tugma o'zgarganini mijoz ko'rib ulgursin
      setTimeout(() => onSuccess(res.order.orderNumber), 900);
    } catch (e) {
      haptic('error');
      if (e instanceof ApiError) {
        if (e.status === 401) {
          /*
           * 401 ning ikki xil sababi bor va ular mijoz uchun butunlay boshqa:
           *
           * 1) initData umuman yo'q — ilova Telegramdan tashqarida ochilgan.
           *    Bunda "autentifikatsiya" so'zi hech narsa tushuntirmaydi.
           * 2) initData bor, lekin server rad etdi — imzo mos kelmadi,
           *    muddati tugadi va h.k. Serverning aytgan sababini
           *    yashirmaymiz: busiz nosozlikni topib bo'lmaydi.
           */
          if (!getInitData()) showAlert(t.orderNeedsTelegram);
          else showAlert(e.message ? `${t.authFailed}: ${e.message}` : t.authFailed);
        } else if (e.issues?.length) {
          toast.error(e.issues.map((i) => i.message).join('. '));
        } else {
          toast.error(e.message);
        }
      } else {
        toast.error(t.error);
      }
    } finally {
      setSubmitting(false);
    }
  };

  // Telegram MainButton ishlatilmaydi: sahifadagi tugma hamma mijozda bir xil ko'rinadi
  useMainButton({ text: t.submitOrder, visible: false, onClick: submit });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
      className="space-y-6"
      noValidate
    >
      {/* ── Aloqa ma'lumotlari ── */}
      <section className="card p-4">
        <h2 className="mb-3.5 text-[15px] font-semibold text-ink-950">{t.contactData}</h2>
        <div className="space-y-3.5">
          <div data-error={Boolean(errors.name)}>
            <Input
              label={t.name}
              required
              value={form.name}
              onChange={(e) => set('name', e.target.value)}
              placeholder={t.namePlaceholder}
              error={errors.name}
              autoComplete="name"
              maxLength={120}
            />
          </div>

          <div data-error={Boolean(errors.phone)}>
            <Input
              label={t.phone}
              required
              type="tel"
              inputMode="tel"
              value={form.phone}
              onChange={(e) => set('phone', e.target.value)}
              onBlur={(e) => set('phone', formatPhone(e.target.value))}
              placeholder={phonePlaceholder()}
              error={errors.phone}
              autoComplete="tel"
              maxLength={25}
            />
          </div>
        </div>
      </section>

      {/* ── Manzil va vaqt ── */}
      {needsAddress && (
        <section className="card p-4">
          <h2 className="mb-3.5 text-[15px] font-semibold text-ink-950">{t.deliveryData}</h2>
          <div className="space-y-3.5">
            <div data-error={Boolean(errors.region)}>
              <Select
                label={t.region}
                required
                value={form.region}
                onChange={(e) => set('region', e.target.value)}
                placeholder={t.regionPlaceholder}
                options={regions}
                error={errors.region}
              />
            </div>

            <Input
              label={t.district}
              value={form.district}
              onChange={(e) => set('district', e.target.value)}
              placeholder={t.districtPlaceholder}
              maxLength={80}
            />

            <div data-error={Boolean(errors.address)}>
              <Input
                label={t.address}
                required
                value={form.address}
                onChange={(e) => set('address', e.target.value)}
                placeholder={t.addressPlaceholder}
                error={errors.address}
                autoComplete="street-address"
                maxLength={400}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label={t.preferredDate}
                type="date"
                value={form.preferredDate}
                min={dateInputValue(0)}
                max={dateInputValue(60)}
                onChange={(e) => set('preferredDate', e.target.value)}
              />
              {/* Tayyor vaqt oraliqlari emas — mijoz XOHLAGAN vaqtini qo'yadi */}
              <Input
                label={t.preferredTime}
                type="time"
                value={form.preferredTime}
                onChange={(e) => set('preferredTime', e.target.value)}
                placeholder={t.timePlaceholder}
              />
            </div>
          </div>
        </section>
      )}

      {/* ── Izoh ── */}
      <section className="card p-4">
        <Textarea
          label={t.comment}
          value={form.comment}
          onChange={(e) => set('comment', e.target.value)}
          placeholder={t.commentPlaceholder}
          rows={3}
          maxLength={1000}
        />
      </section>

      {/* ── Jami ── */}
      {total > 0 && (
        <div className="flex items-center justify-between rounded-2xl bg-aqua-50 px-4 py-3.5">
          <span className="text-[14px] font-medium text-aqua-900">{t.total}</span>
          <span className="text-[18px] font-bold tabular text-aqua-900">{priceLabel(total, lang as Lang)}</span>
        </div>
      )}

      {/*
        Yuborish tugmasi DOIM ko'rinadi.
        Ilgari u faqat Telegram MainButton bo'lmaganda chizilardi — lekin
        MainButton Telegramning eski versiyalarida yoki ba'zi mijozlarda
        ko'rinmaydi, natijada formani to'ldirgan odamda bosadigan tugma
        umuman qolmasdi.
      */}
      <StickyActionBar>
        <Button type="submit" fullWidth size="lg" loading={submitting} disabled={sent}>
          {sent ? `✅ ${t.orderSent}` : submitting ? t.submitting : t.submitOrder}
        </Button>
      </StickyActionBar>
      <div className="h-20" />
    </form>
  );
}
