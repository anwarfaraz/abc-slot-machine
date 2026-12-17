/*
 * Default ABC content for the slot machine.
 * Wheel A: 6 antecedents, Wheel B: 2 behaviours, Wheel C: 3 consequences = 36 combinations.
 *
 * Every item has a `flag`. Its meaning depends on the wheel (see ABC.wheelMeta):
 *   A: antecedent supports safe behaviour
 *   B: behaviour is the desired (safe) behaviour
 *   C: consequence reinforces the behaviour (makes it more likely to happen again)
 */
window.ABC = window.ABC || {};

ABC.wheelMeta = {
  A: { key: 'A', title: 'Antecedent', plural: 'Antecedents', flagLabel: 'Supports safe behaviour', hasSituation: true },
  B: { key: 'B', title: 'Behaviour', plural: 'Behaviours', flagLabel: 'Desired (safe) behaviour', hasSituation: true },
  C: { key: 'C', title: 'Consequence', plural: 'Consequences', flagLabel: 'Reinforces the behaviour', hasSituation: false }
};

ABC.defaults = {
  A: [
    {
      id: 'A1', label: 'Positive messaging', flag: true,
      description: 'Leaders regularly encourage people to speak up about safety.',
      situation: 'At this morning\u2019s toolbox talk the supervisor repeated: \u201cIf something doesn\u2019t feel right, stop and tell us \u2013 we will always back you.\u201d'
    },
    {
      id: 'A2', label: 'Negative messaging', flag: false,
      description: 'Workers hear that reporting concerns creates unnecessary problems.',
      situation: 'Last week a colleague who reported a concern was told he was \u201cslowing everyone down\u201d and \u201ccreating extra paperwork\u201d.'
    },
    {
      id: 'A3', label: 'Culture of care', flag: true,
      description: 'People feel their safety and wellbeing genuinely matter.',
      situation: 'The team lead regularly checks in on how people are doing and makes sure issues they raise are fixed quickly.'
    },
    {
      id: 'A4', label: 'Blame culture', flag: false,
      description: 'People fear being blamed or punished when something goes wrong.',
      situation: 'After the last incident, the person involved was publicly blamed and received a written warning.'
    },
    {
      id: 'A5', label: 'Pressure', flag: false,
      description: 'Deadlines, productivity or customer demands take priority.',
      situation: 'The system must be running again before the next shift \u2013 the customer is waiting and the manager keeps asking for updates.'
    },
    {
      id: 'A6', label: 'Setting expectations / boundaries', flag: true,
      description: 'Leaders clearly explain safety expectations and non-negotiable rules.',
      situation: 'Before the job, the supervisor walked through the task and said clearly: \u201cIsolation and LOTO are non-negotiable here.\u201d'
    }
  ],
  B: [
    {
      id: 'B1', label: 'Stop work & raise safety concern', flag: true,
      description: 'An employee stops an activity because they identify a potential danger and raise the concern.',
      situation: 'During a maintenance task on a conveyor, a technician notices a potential hazard, stops the work and raises the concern.'
    },
    {
      id: 'B2', label: 'Not applying LOTO', flag: false,
      description: 'An employee starts working on equipment without applying the required Lockout/Tagout procedure.',
      situation: 'A technician starts clearing a jam inside a conveyor section without applying Lockout/Tagout.',
      note: 'Assume LOTO is required for this task \u2013 discuss the ABC model, not whether LOTO was needed.'
    }
  ],
  C: [
    {
      id: 'C1', label: 'Positive reinforcement', flag: true,
      description: 'The employee receives appreciation, recognition or support for their behaviour.'
    },
    {
      id: 'C2', label: 'Negative reinforcement', flag: true,
      description: 'An unpleasant condition is removed following the behaviour, making it more likely to happen again.',
      note: 'Negative reinforcement means removing something unpleasant \u2013 not punishment or criticism.'
    },
    {
      id: 'C3', label: 'No action / no response', flag: false,
      description: 'Nobody acknowledges or follows up on the behaviour.'
    }
  ],
  // Jackpot line-ups as [A-id, B-id, C-id]. Editable via the menu > Jackpot combinations.
  jackpots: [
    ['A1', 'B1', 'C1'],
    ['A3', 'B1', 'C1']
  ]
};

/*
 * What a consequence specifically looks like for a given behaviour, keyed "B-id|C-id".
 * direction: 'up' = behaviour more likely to repeat, 'down' = less likely over time.
 */
ABC.consequenceInContext = {
  'B1|C1': {
    happens: 'The supervisor thanks the technician in front of the team and makes sure the hazard is fixed before work restarts.',
    effect: 'Speaking up was rewarded, so it is more likely to happen again.',
    direction: 'up'
  },
  'B1|C2': {
    happens: 'By stopping, the technician no longer has to work next to the hazard and the uneasy feeling disappears.',
    effect: 'Stopping removed something unpleasant (the risk and the discomfort), so it is more likely to happen again.',
    direction: 'up'
  },
  'B1|C3': {
    happens: 'Nobody follows up. The concern is not acknowledged and the technician never hears what happened with it.',
    effect: 'Without any response, people stop seeing the point of speaking up, so it becomes less likely over time.',
    direction: 'down'
  },
  'B2|C1': {
    happens: 'The jam is cleared in minutes and the supervisor praises the technician for getting the system running so quickly.',
    effect: 'The shortcut was rewarded, so the at-risk behaviour is more likely to happen again.',
    direction: 'up'
  },
  'B2|C2': {
    happens: 'By skipping LOTO the technician avoids searching for locks, waiting for an electrician and the frustrated looks from the team.',
    effect: 'Skipping LOTO removed hassle and delay, which reinforces the shortcut.',
    direction: 'up'
  },
  'B2|C3': {
    happens: 'Nobody notices or says anything. The job gets done and nothing happens.',
    effect: 'Silence acts as tacit approval and the time saved still rewards the shortcut, so it is likely to continue.',
    direction: 'up'
  }
};

/* Questions a leader could ask during a Safety Walk, per item id. */
ABC.walkQuestions = {
  A1: 'What do you hear from leaders here about speaking up?',
  A2: 'What reactions have you seen when people raise concerns?',
  A3: 'How do you know that your safety and wellbeing matter here?',
  A4: 'What happens to people here when something goes wrong?',
  A5: 'Where does the time pressure come from, and how does it affect choices on the job?',
  A6: 'How clear are the expectations for this task, and who explained them?',
  B1: 'What made you decide to stop the job \u2013 and what made that easy or hard?',
  B2: 'Talk me through how this task usually gets done \u2013 what makes LOTO easy or difficult here?',
  C1: 'What kind of recognition do people get here, and for what?',
  C2: 'What does this behaviour help people avoid?',
  C3: 'What usually happens after someone does this \u2013 does anyone follow up?'
};

ABC.discussionQuestions = [
  'What makes this behaviour understandable?',
  'Would the consequence reinforce or discourage the behaviour?',
  'What could a leader learn through a meaningful safety conversation?',
  'What antecedent would we want to strengthen or remove?'
];

ABC.leaderReflection = [
  'What would I see?',
  'What would I ask?',
  'What might I learn?',
  'What action would I take afterwards?'
];
