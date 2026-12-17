/* Turns a landed A/B/C combination into an outcome, scenario text and discussion prompts. */
window.ABC = window.ABC || {};

ABC.scenario = (function () {
  function combinationNumber(content, idx) {
    // Matches the workshop numbering: behaviour first, then antecedent, then consequence.
    const nA = content.A.length;
    const nC = content.C.length;
    return idx.B * nA * nC + idx.A * nC + idx.C + 1;
  }

  function totalCombinations(content) {
    return content.A.length * content.B.length * content.C.length;
  }

  function isJackpot(content, a, b, c) {
    return (content.jackpots || []).some(function (j) {
      return j[0] === a.id && j[1] === b.id && j[2] === c.id;
    });
  }

  function classify(a, b, c, jackpot) {
    if (jackpot) {
      return { kind: 'jackpot', badge: 'Safety Culture Jackpot!', headline: 'Jackpot line-up \u2013 this is the pattern we want to see more of.' };
    }
    if (b.flag && c.flag) {
      return { kind: 'good', badge: 'Good practice', headline: a.flag
        ? 'Supportive antecedent, safe behaviour and it is reinforced.'
        : 'The safe behaviour is reinforced \u2013 even though the antecedent works against it.' };
    }
    if (b.flag) {
      return { kind: 'learn', badge: 'Learning opportunity', headline: 'The safe behaviour happened, but nothing reinforces it \u2013 it may fade.' };
    }
    if (c.flag) {
      return { kind: 'warn', badge: 'At-risk behaviour reinforced', headline: 'The shortcut pays off \u2013 so it is likely to happen again.' };
    }
    return { kind: 'learn', badge: 'Learning opportunity', headline: 'Nobody responds \u2013 silence can quietly normalise the at-risk behaviour.' };
  }

  function context(b, c) {
    const known = ABC.consequenceInContext[b.id + '|' + c.id];
    if (known) return known;
    return {
      happens: c.description || c.label,
      effect: c.flag
        ? 'This consequence is likely to make the behaviour happen again.'
        : 'Without reinforcement, this behaviour may change over time \u2013 explore what else rewards or discourages it.',
      direction: c.flag ? 'up' : 'down'
    };
  }

  function surpriseNote(a, b) {
    if (!a.flag && b.flag) {
      return 'Less typical: the safe behaviour happened despite an antecedent that works against it. What made it possible?';
    }
    if (a.flag && !b.flag) {
      return 'Less typical: the shortcut happened despite a supportive antecedent. What else was going on?';
    }
    return '';
  }

  function walkQuestions(a, b, c) {
    return [
      ABC.walkQuestions[a.id] || 'What conditions might have influenced this (\u201c' + a.label + '\u201d)?',
      ABC.walkQuestions[b.id] || 'What made \u201c' + b.label + '\u201d seem like the right choice at the time?',
      ABC.walkQuestions[c.id] || 'What happened afterwards that might reinforce or discourage this behaviour?'
    ];
  }

  return {
    build: function (content, idx) {
      const a = content.A[idx.A];
      const b = content.B[idx.B];
      const c = content.C[idx.C];
      return {
        a: a, b: b, c: c,
        number: combinationNumber(content, idx),
        total: totalCombinations(content),
        outcome: classify(a, b, c, isJackpot(content, a, b, c)),
        situationA: a.situation || a.description,
        situationB: b.situation || b.description,
        consequence: context(b, c),
        surprise: surpriseNote(a, b),
        notes: [b.note, c.note].filter(Boolean),
        walk: walkQuestions(a, b, c)
      };
    },
    combinationNumber: combinationNumber,
    totalCombinations: totalCombinations,
    isJackpot: isJackpot
  };
})();
