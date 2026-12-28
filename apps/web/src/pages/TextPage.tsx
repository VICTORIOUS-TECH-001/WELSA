// Simple editable pages: a hero, a few paragraphs and an optional form.
// Every word comes from the page content in the Admin Studio.

import type { ReactNode } from 'react'
import type { TextPageContent } from '@walsa/shared'
import { PageHero } from '../components/Blocks'
import { usePage } from '../site'

export function TextPage({ id, children }: { id: string; children?: ReactNode }) {
  const c = usePage<Partial<TextPageContent>>(id)
  const paragraphs = c.intro?.paragraphs ?? []
  return (
    <>
      <PageHero title={c.hero?.title ?? ''} subtitle={c.hero?.subtitle ?? ''} image={c.hero?.image ?? ''} />
      <section className="bg-ivory py-20">
        <div className="container-x max-w-3xl">
          {paragraphs.map((p, i) => (
            <p key={i} className="mb-5 text-base leading-7 text-navy-900/80">
              {p}
            </p>
          ))}
          {children ? <div className="mt-10">{children}</div> : null}
        </div>
      </section>
    </>
  )
}
