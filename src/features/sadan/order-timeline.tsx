import { Check, Clock3, Navigation } from 'lucide-react';
import { estimateOrderDeliveryMinutes, orderTimeline, type Entity, type Order } from './engine';

const dateTime = new Intl.DateTimeFormat('ar-IQ', {
  day: '2-digit',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
});

export function OrderTimeline({ order, merchants, customers }: { order: Order; merchants: Entity[]; customers: Entity[] }) {
  const events = orderTimeline(order);
  const estimate = estimateOrderDeliveryMinutes(order, merchants, customers);

  return (
    <section className="order-journey" aria-labelledby={`journey-${order.id}`}>
      <div className="order-journey-head">
        <div>
          <h3 id={`journey-${order.id}`}>التوقيت الكامل للطلب</h3>
          <p>متابعة تاريخ ووقت كل مرحلة من الإنشاء إلى التسليم</p>
        </div>
        {estimate !== null && (
          <div className="delivery-estimate" aria-label={`الوقت المتوقع من الماركت إلى المنزل ${estimate} دقيقة`}>
            <Navigation size={18} />
            <span>من الماركت إلى المنزل<strong>حوالي {estimate} دقيقة</strong></span>
          </div>
        )}
      </div>
      <ol className="order-journey-list">
        {events.map((event) => (
          <li key={event.key} className={event.at ? 'complete' : 'pending'}>
            <span className="journey-marker" aria-hidden="true">{event.at ? <Check size={13} /> : <Clock3 size={13} />}</span>
            <div className="journey-copy">
              <strong>{event.label}</strong>
              {event.at ? (
                <time dateTime={event.at}>{dateTime.format(new Date(event.at))}</time>
              ) : (
                <span>لم يتم بعد</span>
              )}
            </div>
          </li>
        ))}
      </ol>
      {estimate !== null && <p className="estimate-note">الوقت تقديري حسب موقع المتجر والزبون، ولا يشمل وقت التجهيز أو ظروف الزحام.</p>}
    </section>
  );
}
