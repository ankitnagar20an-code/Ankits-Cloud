import type { Metadata } from 'next'
import { HomeHero } from '@/components/sections/home/Hero'
import { Problem } from '@/components/sections/home/Problem'
import { WhatWeDo } from '@/components/sections/home/WhatWeDo'
import { Outcomes } from '@/components/sections/home/Outcomes'
import { WhoItsFor } from '@/components/sections/home/WhoItsFor'
import { HowItStarts } from '@/components/sections/home/HowItStarts'
import { Proof } from '@/components/sections/home/Proof'
import { FAQ } from '@/components/sections/home/FAQ'
import { FinalCTA } from '@/components/sections/home/FinalCTA'
import { ScrollAnimationProvider } from '@/components/ScrollAnimationProvider'

export const metadata: Metadata = {
  title: 'Luma Growth Lab — Growth Systems for B2B Founders',
}

export default function HomePage() {
  return (
    <ScrollAnimationProvider>
      <HomeHero />
      <Problem />
      <WhatWeDo />
      <Outcomes />
      <WhoItsFor />
      <HowItStarts />
      <Proof />
      <FAQ />
      <FinalCTA />
    </ScrollAnimationProvider>
  )
}
