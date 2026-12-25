import { Check, Clock, ChefHat, Package, Bike, PackageCheck, XCircle } from 'lucide-react';
import type { OrderStatus } from '@/lib/types';
import { ORDER_STATUS_FLOW } from '@/lib/format';

const STEP_META: Record<string, { label: string; desc: string; icon: typeof Clock }> = {
  Pending: { label: 'Pending', desc: 'Awaiting approval', icon: Clock },
  Confirmed: { label: 'Confirmed', desc: 'Order approved', icon: Check },
  Preparing: { label: 'Preparing', desc: 'Cooking fresh', icon: ChefHat },
  'Ready for Pickup': { label: 'Ready', desc: 'Packed for rider', icon: Package },
  'Out for Delivery': { label: 'On the Way', desc: 'Rider en route', icon: Bike },
  Delivered: { label: 'Delivered', desc: 'Enjoy your meal!', icon: PackageCheck },
};

export function StatusStepper({ status, rejectionReason }: { status: OrderStatus; rejectionReason?: string }) {
  if (status === 'Cancelled') {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-rose-700">
        <XCircle className="mt-0.5 h-7 w-7 shrink-0" />
        <div>
          <p className="text-sm font-extrabold">Order Cancelled</p>
          <p className="mt-0.5 text-xs opacity-90">
            {rejectionReason
              ? `Reason: ${rejectionReason}`
              : 'This order was cancelled and will not be delivered.'}
          </p>
        </div>
      </div>
    );
  }

  const activeIdx = ORDER_STATUS_FLOW.indexOf(status as (typeof ORDER_STATUS_FLOW)[number]);

  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
      {ORDER_STATUS_FLOW.map((step, idx) => {
        const meta = STEP_META[step];
        const Icon = meta.icon;
        const done = idx <= activeIdx;
        const current = idx === activeIdx;

        return (
          <div
            key={step}
            className={`relative flex items-center gap-2.5 rounded-2xl border p-3 transition-all lg:flex-col lg:text-center ${
              current
                ? 'border-brand-300 bg-brand-50 shadow-sm'
                : done
                ? 'border-emerald-200 bg-emerald-50/60'
                : 'border-gray-100 bg-gray-50/70 opacity-60'
            }`}
          >
            <div
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition ${
                current
                  ? 'bg-brand-500 text-white shadow-pink'
                  : done
                  ? 'bg-emerald-500 text-white'
                  : 'bg-gray-200 text-gray-500'
              }`}
            >
              <Icon className="h-4 w-4" />
            </div>
            <div>
              <p className={`text-xs font-extrabold ${current ? 'text-brand-700' : done ? 'text-emerald-800' : 'text-ink-600'}`}>
                {meta.label}
              </p>
              <p className="text-[10px] text-ink-500">{meta.desc}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
