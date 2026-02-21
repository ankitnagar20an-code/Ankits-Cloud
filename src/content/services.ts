export const servicesContent = {
  hero: {
    heading: `Growth systems for founders who've outgrown guesswork.`,
    subheading: `Three ways to work with us — depending on where you are and how fast you want to move.`,
  },

  tiers: [
    {
      id: `diagnosis`,
      name: `Growth Diagnosis`,
      price: `\u20b91.5L`,
      description: `A focused 2-week audit of your entire growth motion. We find the single biggest constraint and hand you a clear, prioritized action plan.`,
      included: [
        `Channel + pipeline audit`,
        `ICP and positioning review`,
        `Bottleneck identification`,
        `Written report + 90-min debrief`,
        `Prioritized action plan`,
      ],
      cta: { label: `Apply for a Diagnosis`, href: `/contact`, primary: true },
    },
    {
      id: `systems-build`,
      name: `Systems Build`,
      price: `From \u20b98L`,
      description: `We design and deploy your full growth architecture — content engine, outbound, CRM, attribution — and train your team to run it.`,
      included: [
        `Everything in Diagnosis`,
        `Full channel strategy + sequencing`,
        `Content and demand engine setup`,
        `Outbound and inbound workflows`,
        `CRM and automation build`,
        `Hiring + onboarding templates`,
        `Metrics dashboards`,
        `3-5 month engagement`,
      ],
      cta: { label: `Discuss your project`, href: `/contact`, primary: false },
    },
    {
      id: `ongoing-partner`,
      name: `Ongoing Partner`,
      price: `From \u20b93L/mo`,
      description: `We stay in the room as your embedded growth partner — reviewing, adjusting, and building alongside your team on a quarterly basis.`,
      included: [
        `Everything in Systems Build`,
        `Monthly strategy reviews`,
        `Quarterly OKR planning`,
        `Hiring and team advisory`,
        `Slack access to the team`,
        `Priority response within 24h`,
      ],
      cta: { label: `Discuss fit`, href: `/contact`, primary: false },
    },
  ],

  process: {
    heading: `How each engagement works.`,
    steps: [
      {
        number: `01`,
        title: `Diagnosis First`,
        description: `Every engagement starts with the Growth Diagnosis — even if you're moving to a full Systems Build. We don't design before we understand.`,
      },
      {
        number: `02`,
        title: `Co-build with your team`,
        description: `We work alongside your team, not around them. The goal is that they can run the system without us.`,
      },
      {
        number: `03`,
        title: `Measurable milestones`,
        description: `Every engagement has clear deliverables and review points. No ambiguous "we're working on it" retainers.`,
      },
    ],
  },

  cta: {
    heading: `Not sure which tier is right?`,
    subheading: `Start with a Diagnosis. We'll tell you honestly what we think is the right next step.`,
    label: `Apply for a Diagnosis \u2192`,
  },
}
