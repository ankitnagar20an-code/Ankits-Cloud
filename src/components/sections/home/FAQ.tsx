import { Accordion } from '@/components/ui/Accordion'
import { faqItems } from '@/content/faq'

export function FAQ() {
  return (
    <section className="bg-charcoal py-24">
      <div className="section-container">
        <div className="animate-on-scroll max-w-2xl mb-12">
          <div className="amber-line" aria-hidden="true" />
          <h2 className="text-3xl md:text-4xl font-bold text-white">Frequently asked questions.</h2>
        </div>

        <div className="animate-on-scroll max-w-3xl">
          <Accordion items={faqItems} />
        </div>
      </div>
    </section>
  )
}
